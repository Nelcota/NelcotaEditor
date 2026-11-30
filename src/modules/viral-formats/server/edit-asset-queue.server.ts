import { z } from "zod";
import { getJobQueue } from "#/shared/server/job-queue.server";

export const EDIT_ASSET_QUEUE = "process-edit-asset";
const JOB_EXPIRATION_SECONDS = 10 * 60;

export const editAssetJobSchema = z.object({ assetId: z.uuid() });

let queueReady: Promise<void> | null = null;

async function createEditAssetQueue(): Promise<void> {
    try {
        const queue = await getJobQueue();
        await queue.createQueue(EDIT_ASSET_QUEUE, {
            policy: "stately",
            expireInSeconds: JOB_EXPIRATION_SECONDS,
            retryLimit: 2,
            retryDelay: 10,
            retryBackoff: true,
        });
    } catch (error) {
        queueReady = null;
        throw error;
    }
}

export function ensureEditAssetQueue(): Promise<void> {
    queueReady ??= createEditAssetQueue();
    return queueReady;
}
