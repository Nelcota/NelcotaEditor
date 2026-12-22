import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import { poll } from "#/shared/server/poll.server";
import type { JobWithMetadata } from "pg-boss";
import { startAuthEmailWorker } from "#/modules/auth/server/auth-email-queue.server";
import { startStoredBytesBackfill } from "#/modules/processing/server/backfill-stored-bytes.server";
import { processVideo } from "#/modules/processing/server/process-video.server";
import {
    requeueInterruptedVideos,
    startStuckVideoRecovery,
} from "#/modules/processing/server/stuck-video-recovery.server";
import { removeAbandonedVideoWorkspaces } from "#/modules/processing/server/video-workspace.server";
import { startExpiredUploadSweep } from "#/modules/videos/server/expired-upload-sweep.server";
import { startVideoFolderDeletionWorker } from "#/modules/videos/server/video-folder-deletion-queue.server";
import {
    ensureProcessVideoQueue,
    ensureStudioClipRenderQueue,
    PROCESS_VIDEO_QUEUE,
    processVideoJobSchema,
    STUDIO_CLIP_RENDER_QUEUE,
    VIDEO_RUN_QUEUES,
} from "#/modules/processing/server/video-processing-queue.server";
import type { ProcessVideoJob } from "#/modules/processing/server/video-processing-queue.server";
import { createVideoWorkSync } from "#/modules/processing/server/video-work-switch.server";
import { startIdleTicketClosing } from "#/modules/support/server/close-idle-tickets.server";
import { startSupportEmailWorker } from "#/modules/support/server/support-email-queue.server";
import { findVideoById } from "#/modules/video-records/server/video-progress.server";
import { startEditAssetWorker } from "#/modules/viral-formats/server/process-edit-asset.server";
import { startInterruptedEditRecovery } from "#/modules/viral-formats/server/recover-interrupted-edits.server";
import { removeAbandonedEditWorkspaces } from "#/modules/viral-formats/server/edit-workspace.server";
import { startEditRenderWorker } from "#/modules/viral-formats/server/run-edit-render.server";
import { getEnvironment } from "#/shared/server/env.server";
import { getClipRenderCapacity } from "#/shared/server/clip-render-capacity.server";
import { getJobQueue, setJobQueueRole } from "#/shared/server/job-queue.server";
import { logger, withLogContext } from "#/shared/server/logger.server";

/** One person's videos run one after the other, so nobody waits behind someone else's batch. */
const VIDEOS_PER_USER_AT_ONCE = 1;

/** How long a pause or resume from the admin panel takes to reach this worker. */
const VIDEO_WORK_SWITCH_CHECK_MS = 10_000;

/**
 * pg-boss may spend this twice on a stop (its maintenance command, then the running handlers), so
 * twice this stays below the worker's stop_grace_period (45s) in Docker Compose. Past that, Docker
 * kills the process before pg-boss fails the unfinished jobs for a retry.
 */
const GRACEFUL_STOP_TIMEOUT_MS = 20_000;

/** A Studio render re-encodes one clip; one at a time keeps it from taking the render slots. */
const STUDIO_RENDERS_AT_ONCE = 1;

class InvalidJobPayloadError extends Error {
    constructor(queueName: string, issueCount: number) {
        super(`Job of queue ${queueName} has an invalid payload (${issueCount} issue(s))`);
        this.name = "InvalidJobPayloadError";
    }
}

/** The status the video ended in; a video deleted while processing has none. */
async function readFinalStatus(videoId: string): Promise<string> {
    const video = await findVideoById(videoId);

    if (video === null) {
        return "deleted";
    }

    return video.status;
}

/**
 * Ids and timing only: titles, links and transcripts are the person's data. The job and video ids
 * come from the log context around the job.
 */
async function processVideoWithLogs(
    job: ProcessVideoJob,
    signal: AbortSignal,
    queueWaitMs: number,
): Promise<void> {
    const { videoId, runStartedAt } = job;
    const startedAt = performance.now();
    logger.info({ queueWaitMs }, "Job started");

    try {
        await processVideo(videoId, signal, runStartedAt);
    } catch (error) {
        // pg-boss only marks the job failed; this line is the one record of why.
        logger.error({ durationMs: Math.round(performance.now() - startedAt), error }, "Job threw");
        throw error;
    }

    const status = await readFinalStatus(videoId);
    logger.info({ status, durationMs: Math.round(performance.now() - startedAt) }, "Job ended");
}

async function handleJob(job: JobWithMetadata<unknown>): Promise<void> {
    const { id: jobId, name: queueName, data: payload, signal } = job;
    const { createdOn, startAfter, startedOn } = job;
    const result = processVideoJobSchema.safeParse(payload);

    // Throwing makes pg-boss record the job as failed instead of silently completing it.
    if (result.success === false) {
        logger.error(
            { jobId, queueName, issueCount: result.error.issues.length },
            "Rejecting a job with an invalid payload",
        );
        throw new InvalidJobPayloadError(queueName, result.error.issues.length);
    }

    const processingJob = result.data;
    const videoId = processingJob.videoId;
    const eligibleAt = Math.max(createdOn.getTime(), startAfter.getTime());
    const queueWaitMs = Math.max(0, startedOn.getTime() - eligibleAt);
    await withLogContext({ jobId, videoId, queueName }, () =>
        processVideoWithLogs(processingJob, signal, queueWaitMs),
    );
}

async function handleJobs(jobs: Array<JobWithMetadata<unknown>>): Promise<void> {
    for (const job of jobs) {
        await handleJob(job);
    }
}

/**
 * groupConcurrency is tracked in the database, so "one video per person" holds across replicas.
 * Studio renders have their own loop, so one never waits behind other people's whole videos.
 */
async function startVideoWork(): Promise<void> {
    const jobQueue = await getJobQueue();
    const workerConcurrency = getEnvironment().WORKER_CONCURRENCY;
    await ensureStudioClipRenderQueue();

    await jobQueue.work(
        PROCESS_VIDEO_QUEUE,
        {
            includeMetadata: true,
            localConcurrency: workerConcurrency,
            groupConcurrency: VIDEOS_PER_USER_AT_ONCE,
        },
        handleJobs,
    );
    await jobQueue.work(
        STUDIO_CLIP_RENDER_QUEUE,
        {
            includeMetadata: true,
            localConcurrency: STUDIO_RENDERS_AT_ONCE,
            groupConcurrency: VIDEOS_PER_USER_AT_ONCE,
        },
        handleJobs,
    );
}

async function stopVideoWork(): Promise<void> {
    const jobQueue = await getJobQueue();
    await Effect.runPromise(
        Effect.forEach(
            VIDEO_RUN_QUEUES,
            (name) => attempt(() => jobQueue.offWork(name, { wait: true })),
            { concurrency: VIDEO_RUN_QUEUES.length, discard: true },
        ),
    );
}

const syncVideoWork = createVideoWorkSync({
    startWork: startVideoWork,
    stopWork: stopVideoWork,
});

function watchVideoWork(): Effect.Effect<never> {
    const check = Effect.catch(attempt(syncVideoWork), (error) =>
        Effect.sync(() => {
            logger.error({ error }, "Could not check the video processing switch");
        }),
    );

    return poll(VIDEO_WORK_SWITCH_CHECK_MS, check);
}

async function startWorker(): Promise<void> {
    setJobQueueRole("worker");
    await ensureProcessVideoQueue();
    const {
        WORKER_CONCURRENCY: workerConcurrency,
        CLIP_RENDER_MAX_FPS: renderMaxFramesPerSecond,
        TRANSCRIPTION_CONCURRENCY: transcriptionConcurrency,
    } = getEnvironment();
    const { cpuBudget, concurrency, decoderThreads, encoderThreads } = getClipRenderCapacity();

    // Jobs a dead worker held are failed by their heartbeat, and workspaces are removed only when
    // their video's lock is free, so a start never touches the active runs of other replicas.
    await removeAbandonedVideoWorkspaces();
    await removeAbandonedEditWorkspaces();
    await startStoredBytesBackfill();
    await requeueInterruptedVideos();
    await syncVideoWork();
    await startStuckVideoRecovery();
    await startSupportEmailWorker();
    await startIdleTicketClosing();
    await startExpiredUploadSweep();
    await startVideoFolderDeletionWorker();
    await startAuthEmailWorker();
    await startEditRenderWorker();
    await startEditAssetWorker();
    await startInterruptedEditRecovery();
    logger.info(
        {
            workerConcurrency,
            renderCpuBudget: cpuBudget,
            renderConcurrency: concurrency,
            renderDecoderThreads: Number(decoderThreads),
            renderEncoderThreads: Number(encoderThreads),
            renderMaxFramesPerSecond: renderMaxFramesPerSecond ?? null,
            transcriptionConcurrency,
        },
        "Worker ready",
    );
}

async function stopGracefully(): Promise<void> {
    const jobQueue = await getJobQueue();
    await jobQueue.stop({ graceful: true, timeout: GRACEFUL_STOP_TIMEOUT_MS });
    process.exit(0);
}

function waitForShutdown(): Effect.Effect<void> {
    return Effect.callback((resume) => {
        const stop = (): void => resume(Effect.void);
        process.once("SIGTERM", stop);
        process.once("SIGINT", stop);

        return Effect.sync(() => {
            process.off("SIGTERM", stop);
            process.off("SIGINT", stop);
        });
    });
}

await startWorker();

// Stop polling as soon as either signal arrives. pg-boss owns the deadline for active jobs.
const shutdown = new AbortController();
Effect.runFork(watchVideoWork(), { signal: shutdown.signal });
await Effect.runPromise(waitForShutdown());
shutdown.abort();
await Effect.runPromise(
    Effect.catch(attempt(stopGracefully), (error) =>
        Effect.sync(() => {
            logger.error({ error }, "Worker did not stop gracefully");
            process.exit(1);
        }),
    ),
);
