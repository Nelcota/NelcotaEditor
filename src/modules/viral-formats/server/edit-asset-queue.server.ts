import type { QueueOptions } from "pg-boss";
import { z } from "zod";
import { getJobQueue } from "#/shared/server/job-queue.server";

export const EDIT_ASSET_QUEUE = "process-edit-asset";

/**
 * Its ffmpeg run waits for a render slot behind clip and edit renders, and its audio for a Whisper
 * slot behind a video's transcription; 10 minutes ran out under that load and the asset failed.
 */
export const EDIT_ASSET_QUEUE_OPTIONS = {
    expireInSeconds: 20 * 60,
    retryLimit: 2,
    retryDelay: 10,
    retryBackoff: true,
} as const satisfies QueueOptions;

export const editAssetJobSchema = z.object({ assetId: z.uuid() });

let queueReady: Promise<void> | null = null;

/** createQueue leaves an existing queue as it was, so the options are applied again. */
async function createEditAssetQueue(): Promise<void> {
    try {
        const queue = await getJobQueue();
        await queue.createQueue(EDIT_ASSET_QUEUE, {
            policy: "stately",
            ...EDIT_ASSET_QUEUE_OPTIONS,
        });
        await queue.updateQueue(EDIT_ASSET_QUEUE, EDIT_ASSET_QUEUE_OPTIONS);
    } catch (error) {
        queueReady = null;
        throw error;
    }
}

export function ensureEditAssetQueue(): Promise<void> {
    queueReady ??= createEditAssetQueue();
    return queueReady;
}
