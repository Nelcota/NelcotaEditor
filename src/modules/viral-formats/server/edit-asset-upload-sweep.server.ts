import { and, eq } from "drizzle-orm";
import type { QueueOptions } from "pg-boss";
import { z } from "zod";
import { db } from "#/db/database.server";
import { editFormatAssets } from "#/modules/viral-formats/viral-formats.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { getEditAssetDirectory } from "#/shared/server/storage.server";
import { getJobQueue } from "#/shared/server/job-queue.server";

export const EDIT_ASSET_UPLOAD_SWEEP_QUEUE = "sweep-edit-asset-upload";

/**
 * Well past the upload link's 10 minutes, so a slow PUT that started in time has finished and
 * been confirmed before its folder is looked at.
 */
export const EDIT_ASSET_UPLOAD_SWEEP_DELAY_SECONDS = 60 * 60;

const SWEEP_QUEUE_OPTIONS = {
    retryLimit: 3,
    retryDelay: 60,
    retryBackoff: true,
} as const satisfies QueueOptions;

const sweepJobSchema = z.object({ userId: z.string().trim().min(1), assetId: z.uuid() });

export type EditAssetUploadSweep = z.infer<typeof sweepJobSchema>;

/** The folder a direct upload writes to; rebuilt from the owner, never taken from the client. */
export function toEditAssetFolder(sweep: EditAssetUploadSweep): string {
    return `${getEditAssetDirectory(sweep.userId)}/${sweep.assetId}`;
}

let queueReady: Promise<void> | null = null;

async function createSweepQueue(): Promise<void> {
    try {
        const queue = await getJobQueue();
        await queue.createQueue(EDIT_ASSET_UPLOAD_SWEEP_QUEUE, SWEEP_QUEUE_OPTIONS);
        await queue.updateQueue(EDIT_ASSET_UPLOAD_SWEEP_QUEUE, SWEEP_QUEUE_OPTIONS);
    } catch (error) {
        queueReady = null;
        throw error;
    }
}

function ensureSweepQueue(): Promise<void> {
    queueReady ??= createSweepQueue();
    return queueReady;
}

/** Removes later what a browser stored and never confirmed: a closed tab, a lost connection. */
export async function scheduleEditAssetUploadSweep(sweep: EditAssetUploadSweep): Promise<void> {
    await ensureSweepQueue();
    const queue = await getJobQueue();
    const jobId = await queue.send(EDIT_ASSET_UPLOAD_SWEEP_QUEUE, sweep, {
        startAfter: EDIT_ASSET_UPLOAD_SWEEP_DELAY_SECONDS,
    });

    if (jobId === null) {
        throw new Error(
            `Scheduling the upload sweep of edit asset ${sweep.assetId} returned no job`,
        );
    }
}

async function sweepEditAssetUpload(sweep: EditAssetUploadSweep): Promise<void> {
    const rows = await db
        .select({ id: editFormatAssets.id })
        .from(editFormatAssets)
        .where(
            and(eq(editFormatAssets.id, sweep.assetId), eq(editFormatAssets.userId, sweep.userId)),
        )
        .limit(1);

    if (rows.length > 0) {
        return;
    }

    await getFileStorage().deleteFolder(toEditAssetFolder(sweep));
}

export async function startEditAssetUploadSweepWorker(): Promise<void> {
    await ensureSweepQueue();
    const queue = await getJobQueue();
    await queue.work(EDIT_ASSET_UPLOAD_SWEEP_QUEUE, async (jobs) => {
        for (const job of jobs) {
            await sweepEditAssetUpload(sweepJobSchema.parse(job.data));
        }
    });
}
