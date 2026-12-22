import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import * as Fiber from "effect/Fiber";
import { poll } from "#/shared/server/poll.server";
import { isFailureWorthLogging } from "#/modules/processing/server/failure-log-throttle";
import { shouldStopVideoRun } from "#/modules/video-records/server/video-progress.server";
import type { VideoRun } from "#/modules/video-records/server/video-progress.server";
import { logger } from "#/shared/server/logger.server";

const POLL_INTERVAL_MILLISECONDS = 2_000;

export class VideoCancelledError extends Error {
    constructor(videoId: string) {
        super(`Processing of video ${videoId} was cancelled`);
        this.name = "VideoCancelledError";
    }
}

export interface CancellationWatch {
    signal: AbortSignal;
    /** Ends the polling and waits for a check still in flight. */
    stop: () => Promise<void>;
}

/**
 * Polls the video and aborts the returned signal when the user cancels or deletes it, or when a
 * retry starts a newer run. Every long step (download, ffmpeg, Whisper, DeepSeek) listens to it.
 */
export function watchForCancellation(run: VideoRun): CancellationWatch {
    if (run.videoId.trim().length === 0) {
        throw new RangeError("Cannot watch cancellation of a video without an id");
    }

    const controller = new AbortController();
    const videoId = run.videoId;
    let consecutiveFailures = 0;
    const check = Effect.match(
        attempt(() => shouldStopVideoRun(run)),
        {
            onSuccess: (shouldStop) => {
                logRecovery(videoId, consecutiveFailures);
                consecutiveFailures = 0;
                if (shouldStop === true) {
                    controller.abort(new VideoCancelledError(videoId));
                }
            },
            onFailure: (error) => {
                consecutiveFailures += 1;
                logFailure(videoId, consecutiveFailures, error);
            },
        },
    );
    const polling = Effect.runFork(poll(POLL_INTERVAL_MILLISECONDS, check), {
        signal: controller.signal,
    });

    return { signal: controller.signal, stop: () => Effect.runPromise(Fiber.interrupt(polling)) };
}

function logFailure(videoId: string, consecutiveFailures: number, error: unknown): void {
    if (isFailureWorthLogging(consecutiveFailures) === false) {
        return;
    }

    logger.error({ videoId, consecutiveFailures, error }, "Could not check video cancellation");
}

function logRecovery(videoId: string, consecutiveFailures: number): void {
    if (consecutiveFailures === 0) {
        return;
    }

    logger.info({ videoId, consecutiveFailures }, "Video cancellation check recovered");
}
