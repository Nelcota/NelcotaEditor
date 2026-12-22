import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import { rm, stat } from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { db } from "#/db/database.server";
import { transcribeWithinLimit } from "#/modules/transcription/server/transcribe-chunks.server";
import { ensureWhisperModel } from "#/modules/transcription/server/whisper-client.server";
import { MAX_EDIT_ASSET_AUDIO_SECONDS } from "#/modules/viral-formats/model/edit-format-asset";
import { editAssetFileInput } from "#/modules/viral-formats/server/edit-asset-file-input.server";
import {
    EDIT_ASSET_QUEUE,
    editAssetJobSchema,
    ensureEditAssetQueue,
} from "#/modules/viral-formats/server/edit-asset-queue.server";
import { startEditAssetUploadSweepWorker } from "#/modules/viral-formats/server/edit-asset-upload-sweep.server";
import { createEditAssetWorkspace } from "#/modules/viral-formats/server/edit-workspace.server";
import { runFormatFfmpeg } from "#/modules/viral-formats/server/render-presenter.server";
import { editFormatAssets } from "#/modules/viral-formats/viral-formats.schema";
import type { StoredEditFormatAsset } from "#/modules/viral-formats/viral-formats.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { logger } from "#/shared/server/logger.server";

const AUDIO_SAMPLE_RATE = 16_000;
const PCM_SAMPLE_BYTES = 2;
const WAV_HEADER_TOLERANCE_BYTES = 1_024;
const PREVIEW_WIDTH = 640;
const PREVIEW_HEIGHT = 640;

type AssetContent = Pick<StoredEditFormatAsset, "previewKey" | "transcript">;
interface AssetWorkspace {
    workDirectory: string;
    signal: AbortSignal;
}

async function transcribeAsset(
    inputPath: string,
    workspace: AssetWorkspace,
): Promise<AssetContent> {
    const { workDirectory, signal } = workspace;
    const absolutePath = path.join(workDirectory, "context.wav");
    await runFormatFfmpeg(
        [
            ...editAssetFileInput(inputPath, "audio"),
            "-map",
            "0:a:0",
            "-vn",
            "-ac",
            "1",
            "-ar",
            String(AUDIO_SAMPLE_RATE),
            "-c:a",
            "pcm_s16le",
            "-t",
            String(MAX_EDIT_ASSET_AUDIO_SECONDS + 1),
            absolutePath,
        ],
        workspace,
    );
    const { size } = await stat(absolutePath);
    const maxFileSize =
        MAX_EDIT_ASSET_AUDIO_SECONDS * AUDIO_SAMPLE_RATE * PCM_SAMPLE_BYTES +
        WAV_HEADER_TOLERANCE_BYTES;

    if (size > maxFileSize) {
        throw new Error("The edit asset audio exceeds the maximum duration");
    }

    await ensureWhisperModel(signal);
    const speech = await transcribeWithinLimit({ absolutePath, offsetSeconds: 0 }, "", signal);
    const transcript = speech.words.map((word) => word.text).join(" ");

    if (transcript.length === 0) {
        throw new Error("The edit asset has no speech");
    }

    return { previewKey: null, transcript };
}

async function prepareAsset(
    asset: StoredEditFormatAsset,
    workspace: AssetWorkspace,
): Promise<AssetContent> {
    const { id, kind, storageKey } = asset;
    const { workDirectory, signal } = workspace;
    const storage = getFileStorage();
    const inputPath = await storage.getLocalFile(storageKey, workDirectory, { signal });

    if (kind === "audio") {
        return await transcribeAsset(inputPath, workspace);
    }

    const previewPath = path.join(workDirectory, "preview.jpg");
    await runFormatFfmpeg(
        [
            ...editAssetFileInput(inputPath, kind),
            "-map",
            "0:v:0",
            "-frames:v",
            "1",
            "-vf",
            `scale=${PREVIEW_WIDTH}:${PREVIEW_HEIGHT}:force_original_aspect_ratio=decrease`,
            "-q:v",
            "4",
            "-update",
            "1",
            previewPath,
        ],
        workspace,
    );
    const previewKey = path.posix.join(path.posix.dirname(storageKey), `${id}-preview.jpg`);
    await storage.storeLocalFile(previewKey, previewPath, { signal });
    return { previewKey, transcript: null };
}

export async function processEditAsset(assetId: string, signal: AbortSignal): Promise<void> {
    const [asset] = await db
        .select()
        .from(editFormatAssets)
        .where(and(eq(editFormatAssets.id, assetId), eq(editFormatAssets.status, "pending")));

    if (asset === undefined) {
        return;
    }

    await Effect.runPromise(
        Effect.acquireUseRelease(
            attempt(() => createEditAssetWorkspace(assetId)),
            (workDirectory) => attempt(() => saveAsset(asset, { workDirectory, signal })),
            (workDirectory) => attempt(() => rm(workDirectory, { recursive: true, force: true })),
        ),
    );
}

async function saveAsset(asset: StoredEditFormatAsset, workspace: AssetWorkspace): Promise<void> {
    const assetId = asset.id;
    const content = await prepareAsset(asset, workspace);
    const rows = await db
        .update(editFormatAssets)
        .set({ ...content, status: "ready" })
        .where(eq(editFormatAssets.id, assetId))
        .returning({ id: editFormatAssets.id });

    if (rows.length === 0) {
        await getFileStorage().deleteFolder(path.posix.dirname(asset.storageKey));
    }
}

export async function startEditAssetWorker(): Promise<void> {
    await startEditAssetUploadSweepWorker();
    await ensureEditAssetQueue();
    const queue = await getJobQueue();
    await queue.work(EDIT_ASSET_QUEUE, { includeMetadata: true }, async (jobs) => {
        for (const job of jobs) {
            const { assetId } = editAssetJobSchema.parse(job.data);

            try {
                await processEditAsset(assetId, job.signal);
            } catch (error) {
                await recordAssetFailure(assetId, error, job.retryCount >= job.retryLimit);
            }
        }
    });
}

async function recordAssetFailure(
    assetId: string,
    error: unknown,
    isFinalAttempt: boolean,
): Promise<void> {
    if (isFinalAttempt === false) {
        throw error;
    }

    logger.error({ error, assetId }, "Edit asset processing failed");
    const [asset] = await db
        .update(editFormatAssets)
        .set({ status: "failed" })
        .where(eq(editFormatAssets.id, assetId))
        .returning({ storageKey: editFormatAssets.storageKey });

    if (asset !== undefined) {
        await getFileStorage().deleteFolder(path.posix.dirname(asset.storageKey));
    }
}
