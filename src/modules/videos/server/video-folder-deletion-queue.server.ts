import type { Db as JobDatabase } from "pg-boss";
import { z } from "zod";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { logger } from "#/shared/server/logger.server";
import { getVideoDirectory } from "#/shared/server/storage.server";

export const VIDEO_FOLDER_DELETION_QUEUE = "delete-video-folder";

// A store that is down for hours still gets the folder deleted once it is back.
const RETRY_LIMIT = 12;
const FIRST_RETRY_DELAY_SECONDS = 30;
const MAX_RETRY_DELAY_SECONDS = 60 * 60;
const ONE_WEEK_IN_SECONDS = 7 * 24 * 60 * 60;

const videoFolderDeletionJobSchema = z.object({
    videoId: z.uuid(),
});

class InvalidVideoFolderDeletionJobError extends Error {
    constructor(jobId: string) {
        super(`Job ${jobId} of queue ${VIDEO_FOLDER_DELETION_QUEUE} has an invalid payload`);
        this.name = "InvalidVideoFolderDeletionJobError";
    }
}

let queueReadyPromise: Promise<void> | null = null;

async function createVideoFolderDeletionQueue(): Promise<void> {
    const jobQueue = await getJobQueue();
    await jobQueue.createQueue(VIDEO_FOLDER_DELETION_QUEUE, {
        retryLimit: RETRY_LIMIT,
        retryDelay: FIRST_RETRY_DELAY_SECONDS,
        retryBackoff: true,
        retryDelayMax: MAX_RETRY_DELAY_SECONDS,
        deleteAfterSeconds: ONE_WEEK_IN_SECONDS,
    });
}

/** A failed attempt is forgotten, so a database hiccup does not break every later enqueue. */
async function createVideoFolderDeletionQueueOrReset(): Promise<void> {
    try {
        await createVideoFolderDeletionQueue();
    } catch (error) {
        queueReadyPromise = null;
        throw error;
    }
}

/** Call before opening the transaction that enqueues: creating the queue is not part of it. */
export function ensureVideoFolderDeletionQueue(): Promise<void> {
    if (queueReadyPromise === null) {
        queueReadyPromise = createVideoFolderDeletionQueueOrReset();
    }

    return queueReadyPromise;
}

/** Sent with the transaction that deletes the row, so the folder is deleted only if it commits. */
export async function enqueueVideoFolderDeletion(
    videoId: string,
    jobDatabase: JobDatabase,
): Promise<void> {
    if (videoId.trim().length === 0) {
        throw new RangeError("Cannot delete the folder of a video without an id");
    }

    const jobQueue = await getJobQueue();
    const jobId = await jobQueue.send(
        VIDEO_FOLDER_DELETION_QUEUE,
        { videoId },
        { db: jobDatabase },
    );

    if (jobId === null) {
        throw new Error(`Enqueuing the folder deletion of video ${videoId} returned no job`);
    }
}

interface QueuedVideoFolderDeletion {
    id: string;
    data: unknown;
}

/** Deleting a folder that is already gone succeeds, so a retry after a partial run is safe. */
async function deleteQueuedVideoFolder(job: QueuedVideoFolderDeletion): Promise<void> {
    const result = videoFolderDeletionJobSchema.safeParse(job.data);

    if (result.success === false) {
        logger.error(
            { jobId: job.id },
            "Rejecting a video folder deletion job with an invalid payload",
        );
        throw new InvalidVideoFolderDeletionJobError(job.id);
    }

    const videoId = result.data.videoId;

    try {
        await getFileStorage().deleteFolder(getVideoDirectory(videoId));
    } catch (error) {
        // pg-boss retries with backoff; this line is the one record of why.
        logger.error({ jobId: job.id, videoId, error }, "Video folder not deleted");
        throw error;
    }

    logger.info({ jobId: job.id, videoId }, "Video folder deleted");
}

export async function startVideoFolderDeletionWorker(): Promise<void> {
    await ensureVideoFolderDeletionQueue();
    const jobQueue = await getJobQueue();

    await jobQueue.work(VIDEO_FOLDER_DELETION_QUEUE, async (jobs) => {
        for (const job of jobs) {
            await deleteQueuedVideoFolder(job);
        }
    });
}
