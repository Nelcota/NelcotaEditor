import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "#/db/database.server";
import { storeProcessedVideoFile } from "#/modules/processing/server/store-processed-video-file.server";
import { runVideoStorageTransaction } from "#/modules/processing/server/video-storage-transaction.server";
import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { contrastPlanSchema } from "#/modules/viral-formats/model/contrast-plan";
import {
    InvalidEditJobError,
    MissingEditSourceError,
} from "#/modules/viral-formats/model/edit-errors";
import { findTranscriptWords } from "#/modules/transcription/server/find-transcript-words.server";
import { videos } from "#/modules/video-records/video-records.schema";
import { gamifiedPlanSchema } from "#/modules/viral-formats/model/gamified-plan";
import { hackingPlanSchema } from "#/modules/viral-formats/model/hacking-plan";
import { rankingPlanSchema } from "#/modules/viral-formats/model/ranking-plan";
import {
    listSplitScreenSourceIds,
    splitScreenPlanSchema,
} from "#/modules/viral-formats/model/split-screen-plan";
import {
    RENDER_EDIT_QUEUE,
    ensureRenderEditQueue,
    renderEditJobSchema,
} from "#/modules/viral-formats/server/edit-render-queue.server";
import { renderContrast } from "#/modules/viral-formats/server/render-contrast.server";
import { renderEditVisuals } from "#/modules/viral-formats/server/render-edit-visuals.server";
import { renderGamified } from "#/modules/viral-formats/server/render-gamified.server";
import { renderHacking } from "#/modules/viral-formats/server/render-hacking.server";
import { renderRanking } from "#/modules/viral-formats/server/render-ranking.server";
import { renderSplitScreen } from "#/modules/viral-formats/server/render-split-screen.server";
import type { Edit } from "#/modules/viral-formats/viral-formats.schema";
import { edits } from "#/modules/viral-formats/viral-formats.schema";
import { getEnvironment } from "#/shared/server/env.server";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { logger, withLogContext } from "#/shared/server/logger.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

/** The person reads this; what went wrong goes to the log. */
const RENDER_FAILED_MESSAGE =
    "Não foi possível montar o vídeo. Peça ao Claude para tentar de novo.";
const RENDER_TIMEOUT_MS = 2 * 60 * 60 * 1000;
const EDITS_WORK_FOLDER = "edits";

/** Takes the edit only while it waits, so a second delivery of the job renders nothing twice. */
async function claimEdit(editId: string, attempt: number): Promise<Edit | null> {
    const rows = await db
        .update(edits)
        .set({ status: "rendering", errorMessage: null })
        .where(
            and(eq(edits.id, editId), eq(edits.status, "queued"), eq(edits.renderAttempt, attempt)),
        )
        .returning();

    return rows[0] ?? null;
}

/** Every video the plan reads, downloaded into the work folder when storage is remote. */
async function prepareLocalVideos(
    userId: string,
    videoIds: Array<string>,
    context: { directory: string; signal: AbortSignal },
): Promise<Map<string, string>> {
    const { directory, signal } = context;
    const rows = await db
        .select({ id: videos.id, sourcePath: videos.sourcePath })
        .from(videos)
        .where(and(eq(videos.userId, userId), inArray(videos.id, videoIds)));
    const storage = getFileStorage();
    const localPaths = new Map<string, string>();

    for (const row of rows) {
        if (row.sourcePath === null) {
            throw new MissingEditSourceError(row.id);
        }

        localPaths.set(row.id, await storage.getLocalFile(row.sourcePath, directory, { signal }));
    }

    return localPaths;
}

async function renderEdit(edit: Edit, workDirectory: string, signal: AbortSignal): Promise<string> {
    const { userId, videoId, format } = edit;

    if (format === "split-screen") {
        const plan = splitScreenPlanSchema.parse(edit.plan);
        const localPaths = await prepareLocalVideos(
            userId,
            [videoId, ...listSplitScreenSourceIds(plan)],
            { directory: workDirectory, signal },
        );
        const rawVideoPath = requireLocalVideo(localPaths, videoId);
        const words = await requireTranscript(videoId);

        return await renderSplitScreen({
            plan,
            words,
            rawVideoPath,
            examplePaths: localPaths,
            workDirectory,
            signal,
        });
    }

    const localPaths = await prepareLocalVideos(userId, [videoId], {
        directory: workDirectory,
        signal,
    });
    const rawVideoPath = requireLocalVideo(localPaths, videoId);

    if (format === "generic") {
        const plan = gamifiedPlanSchema.parse(edit.plan);
        const words = await requireTranscript(videoId);

        return await renderGamified({ plan, words, rawVideoPath, workDirectory, signal });
    }

    if (format === "hacking") {
        const plan = hackingPlanSchema.parse(edit.plan);
        const words = await requireTranscript(videoId);

        return await renderHacking({ plan, words, rawVideoPath, workDirectory, signal });
    }

    if (format === "ranking") {
        const plan = rankingPlanSchema.parse(edit.plan);
        const words = await requireTranscript(videoId);

        return await renderRanking({ plan, words, rawVideoPath, workDirectory, signal });
    }

    const plan = contrastPlanSchema.parse(edit.plan);
    return await renderContrast({ plan, rawVideoPath, workDirectory, signal });
}

async function requireTranscript(videoId: string): Promise<ReadonlyArray<TranscriptWord>> {
    const words = await findTranscriptWords(videoId);

    if (words === null) {
        throw new MissingEditSourceError(videoId);
    }

    return words;
}

function requireLocalVideo(localPaths: ReadonlyMap<string, string>, videoId: string): string {
    const localPath = localPaths.get(videoId);

    if (localPath === undefined) {
        throw new MissingEditSourceError(videoId);
    }

    return localPath;
}

async function renderAndStore(
    edit: Edit,
    workDirectory: string,
    signal: AbortSignal,
): Promise<void> {
    const outputPath = await renderEdit(edit, workDirectory, signal);
    const finalPath = await renderEditVisuals(edit, { outputPath, workDirectory, signal });
    // A late worker must never overwrite the new attempt's output.
    const key = `videos/${edit.videoId}/edits/${edit.id}-${edit.renderAttempt}.mp4`;
    await storeProcessedVideoFile({ key, localPath: finalPath, signal }, async (bytes) => {
        await recordOutput(edit, { key, bytes }, signal);
    });
}

async function recordOutput(
    edit: Edit,
    output: { key: string; bytes: number },
    signal: AbortSignal,
): Promise<void> {
    const { key, bytes } = output;

    await runVideoStorageTransaction(
        { userId: edit.userId, byteDelta: bytes },
        async (transaction) => {
            signal.throwIfAborted();

            const saved = await transaction
                .update(edits)
                .set({ status: "done", outputPath: key, outputBytes: bytes })
                .where(
                    and(
                        eq(edits.id, edit.id),
                        eq(edits.renderAttempt, edit.renderAttempt),
                        eq(edits.status, "rendering"),
                    ),
                )
                .returning({ id: edits.id });

            if (saved.length === 0) {
                throw new Error("Edit is no longer waiting for this render attempt");
            }
        },
    );
}

async function markRenderFailed(edit: Edit, error: unknown): Promise<void> {
    let errorMessage = RENDER_FAILED_MESSAGE;

    if (error instanceof UserFacingError) {
        errorMessage = error.message;
    }

    await db
        .update(edits)
        .set({ status: "failed", errorMessage })
        .where(
            and(
                eq(edits.id, edit.id),
                eq(edits.renderAttempt, edit.renderAttempt),
                eq(edits.status, "rendering"),
            ),
        );
}

async function runClaimedEdit(edit: Edit, jobSignal: AbortSignal): Promise<void> {
    const workDirectory = path.join(
        getEnvironment().WORK_DIR,
        EDITS_WORK_FOLDER,
        `${edit.id}-${edit.renderAttempt}`,
    );
    const startedAt = performance.now();

    try {
        await mkdir(workDirectory, { recursive: true });
        const signal = AbortSignal.any([jobSignal, AbortSignal.timeout(RENDER_TIMEOUT_MS)]);
        await renderAndStore(edit, workDirectory, signal);
        logger.info({ durationMs: Math.round(performance.now() - startedAt) }, "Edit rendered");
    } catch (error) {
        logger.error({ error }, "Edit render failed");

        if (jobSignal.aborted === true) {
            throw error;
        }

        await markRenderFailed(edit, error);
    } finally {
        await rm(workDirectory, { recursive: true, force: true });
    }
}

/** One render job: a failure is recorded on the edit, so the job itself completes. */
export async function runEditRender(
    payload: unknown,
    signal = new AbortController().signal,
): Promise<void> {
    const result = renderEditJobSchema.safeParse(payload);

    if (result.success === false) {
        throw new InvalidEditJobError(RENDER_EDIT_QUEUE);
    }

    const editId = result.data.editId;
    await withLogContext({ editId }, async () => {
        const edit = await claimEdit(editId, result.data.attempt);

        if (edit === null) {
            logger.warn("Edit render skipped: the edit is not waiting");
            return;
        }

        await runClaimedEdit(edit, signal);
    });
}

/** Runs in the worker, which has ffmpeg and the work folder. */
export async function startEditRenderWorker(): Promise<void> {
    await ensureRenderEditQueue();
    const jobQueue = await getJobQueue();

    await jobQueue.work(RENDER_EDIT_QUEUE, async (jobs) => {
        for (const job of jobs) {
            await runEditRender(job.data, job.signal);
        }
    });
}
