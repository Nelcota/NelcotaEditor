import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import * as Schedule from "effect/Schedule";
import { releaseRenderingClips } from "#/modules/clips/server/release-rendering-clips.server";
import { ensureHighlights } from "#/modules/highlights/server/select-highlights.server";
import { watchForCancellation } from "#/modules/processing/server/cancellation-watch.server";
import { measureVideoStage } from "#/modules/processing/server/measure-video-stage.server";
import { finishStoppedVideo } from "#/modules/processing/server/finish-stopped-video.server";
import { renderPendingClips } from "#/modules/processing/server/render-pending-clips.server";
import { runWithVideoProcessingLock } from "#/modules/processing/server/video-processing-lock.server";
import { enqueueVideoProcessing } from "#/modules/processing/server/video-processing-queue.server";
import { ensureTranscript } from "#/modules/transcription/server/transcribe-video.server";
import { prepareVideoSource } from "#/modules/processing/server/prepare-video-source.server";
import {
    createVideoWorkspace,
    removeVideoWorkspace,
} from "#/modules/processing/server/video-workspace.server";
import { toOverallPercent } from "#/modules/processing/model/processing-stages";
import {
    findVideoById,
    markVideoDone,
    toVideoRun,
    updateVideoStage,
} from "#/modules/video-records/server/video-progress.server";
import type { VideoRun } from "#/modules/video-records/server/video-progress.server";
import { isVideoFinished } from "#/modules/video-records/model/video-status";
import type { VideoStatus } from "#/modules/video-records/model/video-status";
import type { Video } from "#/modules/video-records/video-records.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { getVideoDirectory } from "#/shared/server/storage.server";
import { toUserMessage } from "#/shared/server/user-facing-error";
import { logger } from "#/shared/server/logger.server";

/**
 * Stages report their own progress (0 to 100); the pipeline owns how that maps onto the whole run,
 * so the stage modules never depend on processing.
 */
function saveStageProgress(
    video: Video,
    status: VideoStatus,
): (stagePercent: number) => Promise<void> {
    const run = toVideoRun(video);

    return (stagePercent) =>
        updateVideoStage(run, status, toOverallPercent(status, stagePercent, video.purpose));
}

/** Marks the run done, unless a cancel arrived after its last step: that still wins over "done". */
async function finishVideo(run: VideoRun, videoId: string): Promise<void> {
    if ((await markVideoDone(run)) === false) {
        // Records nothing unless this run was the one the user cancelled.
        await finishStoppedVideo(run, null);
        return;
    }

    logger.info({ videoId }, "Video processing completed");
}

/**
 * The whole pipeline: source → transcript → highlights → clips (a format video stops after the
 * transcript). Every step skips work that is already saved, so running it again resumes where it
 * stopped.
 */
function runStages(
    video: Video,
    workDirectory: string,
    signal: AbortSignal,
): Effect.Effect<void, unknown> {
    const videoId = video.id;
    const run = toVideoRun(video);
    const checkCancellation = Effect.try({
        try: () => signal.throwIfAborted(),
        catch: (error) => error,
    });

    return Effect.gen(function* () {
        yield* checkCancellation;
        const source = yield* measureVideoStage({ videoId, name: "source" }, () =>
            prepareVideoSource(video, { signal, workDirectory }),
        );
        const localSourcePath = source.localSourcePath;
        yield* checkCancellation;
        const words = yield* measureVideoStage({ videoId, name: "transcript" }, () =>
            ensureTranscript({
                videoId,
                localSourcePath,
                workDirectory,
                language: video.transcriptionLanguage,
                signal,
                saveProgress: saveStageProgress(video, "transcribing"),
            }),
        );

        // A raw video for a format edit stops here: the person's Claude plans its edit from the
        // transcript, so no highlights or clips are made (and no DeepSeek call is spent).
        if (video.purpose === "format") {
            yield* checkCancellation;
            yield* attempt(() => finishVideo(run, videoId));
            return;
        }

        yield* checkCancellation;
        const clips = yield* measureVideoStage({ videoId, name: "highlights" }, () =>
            ensureHighlights({
                video,
                words,
                durationSeconds: source.durationSeconds,
                signal,
                saveProgress: saveStageProgress(video, "selecting"),
            }),
        );

        yield* checkCancellation;
        yield* measureVideoStage({ videoId, name: "clips" }, () =>
            renderPendingClips({
                run,
                userId: video.userId,
                localSourcePath,
                workDirectory,
                clips,
                words,
                signal,
            }),
        );
        yield* checkCancellation;
        yield* attempt(() => finishVideo(run, videoId));
    });
}

function runPipeline(video: Video, signal: AbortSignal): Effect.Effect<void, unknown> {
    const videoId = video.id;
    return Effect.acquireUseRelease(
        attempt(() => createVideoWorkspace(videoId)),
        (directory) => runStages(video, directory, signal),
        () => attempt(() => removeVideoWorkspace(videoId)),
    );
}

/**
 * A video deleted while the worker held it ("queued" videos can be deleted) reads as cancelled.
 * Steps that ran meanwhile may have re-created its folder, so remove what nothing will ever own.
 */
async function removeFilesOfDeletedVideo(videoId: string): Promise<void> {
    const video = await findVideoById(videoId);

    if (video !== null) {
        return;
    }

    await getFileStorage().deleteFolder(getVideoDirectory(videoId));
}

const LOCKED_VIDEO_RETRY_SECONDS = 60;
const RECORD_STOP_ATTEMPTS = 3;
const RECORD_STOP_RETRY_DELAY_MILLISECONDS = 2_000;

// The stop transition is idempotent. A failed write must never retry the render itself.
function recordStop(
    run: VideoRun,
    error: unknown,
    signal: AbortSignal,
): Effect.Effect<void, unknown> {
    const videoId = run.videoId;
    let attempts = 0;

    if (signal.aborted === true) {
        logger.info({ videoId }, "Video run stopped");
    }

    if (signal.aborted === false) {
        logger.error({ videoId, error }, "Failed to process video");
    }

    const writeStop = attempt(() => {
        attempts += 1;
        if (signal.aborted === true) {
            return finishStoppedVideo(run, null);
        }

        return finishStoppedVideo(run, toUserMessage(error));
    });
    return writeStop.pipe(
        Effect.tapError((writeError) =>
            Effect.sync(() => {
                logger.error(
                    {
                        videoId,
                        attempt: attempts,
                        maxAttempts: RECORD_STOP_ATTEMPTS,
                        error: writeError,
                    },
                    "Could not record the video stop",
                );
            }),
        ),
        Effect.retry({
            times: RECORD_STOP_ATTEMPTS - 1,
            schedule: Schedule.spaced(RECORD_STOP_RETRY_DELAY_MILLISECONDS),
        }),
    );
}

async function runAndRecord(video: Video, jobSignal: AbortSignal): Promise<void> {
    const run = toVideoRun(video);
    const videoId = video.id;
    const processing = Effect.acquireUseRelease(
        Effect.sync(() => watchForCancellation(run)),
        (watch) => {
            const signal = AbortSignal.any([jobSignal, watch.signal]);
            const reset = attempt(() => {
                signal.throwIfAborted();
                return releaseRenderingClips(videoId, "pending");
            });

            return reset.pipe(
                Effect.andThen(runPipeline(video, signal)),
                Effect.catch((error) => recordStop(run, error, signal)),
            );
        },
        (watch) => attempt(watch.stop),
    );

    await Effect.runPromise(processing);
    await removeFilesOfDeletedVideo(videoId);
    jobSignal.throwIfAborted();
}

/**
 * Read under the lock, after any earlier run let go of the video, so this run carries the start
 * time of the request it serves.
 */
async function runIfStillQueued(
    videoId: string,
    signal: AbortSignal,
    expectedRunStart: string | null | undefined,
): Promise<void> {
    const video = await findVideoById(videoId);

    // Finished, cancelled or deleted while waiting in the queue: nothing to do.
    if (video === null || isVideoFinished(video.status) === true) {
        return;
    }

    const currentRunStart = video.processingStartedAt?.toISOString() ?? null;

    if (expectedRunStart !== undefined && expectedRunStart !== currentRunStart) {
        await enqueueCurrentRun(video, 0);
        return;
    }

    await runAndRecord(video, signal);
}

function enqueueCurrentRun(video: Video, startAfterSeconds: number): Promise<void> {
    const { id: videoId, userId, processingStartedAt } = video;
    return enqueueVideoProcessing(
        { videoId, userId, processingStartedAt, startAfterSeconds },
        null,
    );
}

/**
 * Another run holds the lock, maybe a stale one that never lets go. A job waits a while and tries
 * again, so an unfinished video always has one; once the holder finishes it, that job is a no-op.
 */
async function retryWhenLockIsFree(videoId: string): Promise<void> {
    const video = await findVideoById(videoId);

    if (video === null || isVideoFinished(video.status) === true) {
        return;
    }

    await enqueueCurrentRun(video, LOCKED_VIDEO_RETRY_SECONDS);
    logger.info({ videoId }, "Video already processing in another run, retrying later");
}

/** Two workers (replicas, an overlapping restart) never process the same video at once. */
export async function processVideo(
    videoId: string,
    signal: AbortSignal,
    expectedRunStart?: string | null,
): Promise<void> {
    signal.throwIfAborted();
    const hasRun = await runWithVideoProcessingLock(videoId, () =>
        runIfStillQueued(videoId, signal, expectedRunStart),
    );

    if (hasRun === false) {
        signal.throwIfAborted();
        await retryWhenLockIsFree(videoId);
    }
}
