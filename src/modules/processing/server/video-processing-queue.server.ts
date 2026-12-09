import { sql } from "drizzle-orm";
import type { Db as JobDatabase, SendOptions } from "pg-boss";
import { z } from "zod";
import { getJobQueue } from "#/shared/server/job-queue.server";

export const PROCESS_VIDEO_QUEUE = "process-video";
/**
 * A Studio render of one clip runs the same pipeline, which skips every saved step, but in its own
 * queue: behind the processing queue it waited for other people's whole videos (one at a time,
 * each allowed six hours) to re-render a few seconds of one clip.
 */
export const STUDIO_CLIP_RENDER_QUEUE = "render-studio-clip";
/** Both queues run a video's pipeline; a video has a live job when either holds one. */
export const VIDEO_RUN_QUEUES = [PROCESS_VIDEO_QUEUE, STUDIO_CLIP_RENDER_QUEUE] as const;
/** The queue names as a parameter list, for `job.name in (...)` against pg-boss's table. */
export const VIDEO_RUN_QUEUE_NAMES = sql.join(
    VIDEO_RUN_QUEUES.map((queueName) => sql`${queueName}`),
    sql`, `,
);

type VideoRunQueue = (typeof VIDEO_RUN_QUEUES)[number];

const SIX_HOURS_IN_SECONDS = 6 * 60 * 60;
// Bringing the source back in (up to 5 GB) and encoding one clip; past this the run is stuck and
// the stuck video recovery sends it to the processing queue.
const ONE_HOUR_IN_SECONDS = 60 * 60;
// A worker refreshes the heartbeat every 30 s while it runs the job. When it dies (restart, crash,
// another replica going away), the job is failed a minute later instead of blocking the video's
// next job for hours, and no worker has to assume it is the only one.
const JOB_HEARTBEAT_SECONDS = 60;

const QUEUE_EXPIRATION_SECONDS: Record<VideoRunQueue, number> = {
    [PROCESS_VIDEO_QUEUE]: SIX_HOURS_IN_SECONDS,
    [STUDIO_CLIP_RENDER_QUEUE]: ONE_HOUR_IN_SECONDS,
};

export const processVideoJobSchema = z.object({
    videoId: z.uuid(),
    runStartedAt: z.iso.datetime().nullable().optional(),
});

export type ProcessVideoJob = z.infer<typeof processVideoJobSchema>;

const queueReadyPromises = new Map<VideoRunQueue, Promise<void>>();

async function createVideoRunQueue(name: VideoRunQueue): Promise<void> {
    const jobQueue = await getJobQueue();
    // "stately" + singletonKey: at most one queued and one running job per video.
    // Failures are recorded on the video and retried by the user, so pg-boss does not retry.
    await jobQueue.createQueue(name, {
        policy: "stately",
        expireInSeconds: QUEUE_EXPIRATION_SECONDS[name],
        retryLimit: 0,
    });
}

/** A failed attempt is forgotten, so a database hiccup does not break every later enqueue. */
async function createVideoRunQueueOrReset(name: VideoRunQueue): Promise<void> {
    try {
        await createVideoRunQueue(name);
    } catch (error) {
        queueReadyPromises.delete(name);
        throw error;
    }
}

function ensureVideoRunQueue(name: VideoRunQueue): Promise<void> {
    const ready = queueReadyPromises.get(name) ?? createVideoRunQueueOrReset(name);
    queueReadyPromises.set(name, ready);
    return ready;
}

export function ensureProcessVideoQueue(): Promise<void> {
    return ensureVideoRunQueue(PROCESS_VIDEO_QUEUE);
}

export function ensureStudioClipRenderQueue(): Promise<void> {
    return ensureVideoRunQueue(STUDIO_CLIP_RENDER_QUEUE);
}

export interface VideoProcessingRequest {
    videoId: string;
    userId: string;
    processingStartedAt: Date | null;
    /** Seconds the job waits before a worker may take it; it starts at once when absent. */
    startAfterSeconds?: number;
}

/**
 * The group lets the worker run one video per person at a time, so nobody waits behind another
 * person's whole batch.
 */
export function buildVideoRunSendOptions(request: VideoProcessingRequest): SendOptions {
    const { videoId, userId } = request;
    const startAfterSeconds = request.startAfterSeconds ?? 0;

    if (videoId.trim().length === 0) {
        throw new RangeError("Cannot enqueue processing for a video without an id");
    }

    if (userId.trim().length === 0) {
        throw new RangeError(`Cannot enqueue processing of video ${videoId} without its owner`);
    }

    if (Number.isFinite(startAfterSeconds) === false || startAfterSeconds < 0) {
        throw new RangeError(`Invalid start delay for video ${videoId}: ${startAfterSeconds}`);
    }

    return {
        singletonKey: videoId,
        group: { id: userId },
        heartbeatSeconds: JOB_HEARTBEAT_SECONDS,
        startAfter: startAfterSeconds,
    };
}

interface VideoRunTarget {
    queue: VideoRunQueue;
    jobDatabase: JobDatabase | null;
}

async function sendVideoRun(
    request: VideoProcessingRequest,
    target: VideoRunTarget,
): Promise<void> {
    const { queue, jobDatabase } = target;
    const options = buildVideoRunSendOptions(request);
    const payload = {
        videoId: request.videoId,
        runStartedAt: request.processingStartedAt?.toISOString() ?? null,
    } satisfies ProcessVideoJob;

    await ensureVideoRunQueue(queue);
    const jobQueue = await getJobQueue();

    if (jobDatabase === null) {
        await jobQueue.send(queue, payload, options);
        return;
    }

    await jobQueue.send(queue, payload, { ...options, db: jobDatabase });
}

/**
 * Pass the jobDatabase of an open transaction to send the job with the row that needs it: both
 * commit or neither does, so a failed request leaves no orphan job and no video without a job.
 */
export async function enqueueVideoProcessing(
    request: VideoProcessingRequest,
    jobDatabase: JobDatabase | null,
): Promise<void> {
    await sendVideoRun(request, { queue: PROCESS_VIDEO_QUEUE, jobDatabase });
}

/** A Studio render of a finished video's clip, in the transaction that applied the draft. */
export async function enqueueStudioClipRender(
    request: VideoProcessingRequest,
    jobDatabase: JobDatabase,
): Promise<void> {
    await sendVideoRun(request, { queue: STUDIO_CLIP_RENDER_QUEUE, jobDatabase });
}
