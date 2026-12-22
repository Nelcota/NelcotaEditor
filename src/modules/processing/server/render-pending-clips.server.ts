import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import {
    recordRenderedClip,
    renderClip,
    setClipStatus,
} from "#/modules/clips/server/render-clip.server";
import type { LocalClipFile } from "#/modules/clips/server/render-clip.server";
import type { Clip } from "#/modules/clips/clips.schema";
import { toOverallPercent } from "#/modules/processing/model/processing-stages";
import { runWithConcurrency } from "#/shared/server/run-with-concurrency.server";
import { storeProcessedVideoFile } from "#/modules/processing/server/store-processed-video-file.server";
import { runVideoStorageTransaction } from "#/modules/processing/server/video-storage-transaction.server";
import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { updateVideoStage } from "#/modules/video-records/server/video-progress.server";
import type { VideoRun } from "#/modules/video-records/server/video-progress.server";
import { StorageQuotaExceededError } from "#/modules/videos/model/storage-quota-exceeded-error";
import { getClipRenderCapacity } from "#/shared/server/clip-render-capacity.server";
import { getEnvironment } from "#/shared/server/env.server";
import { runWithProgress } from "#/shared/server/run-with-progress.server";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { UserFacingError } from "#/shared/server/user-facing-error";
import { logger } from "#/shared/server/logger.server";

const PERCENT = 100;

interface RenderPendingClipsInput {
    run: VideoRun;
    userId: string;
    /** A local copy of the source that ffmpeg can read. */
    localSourcePath: string;
    /** The run's folder; renders are written here before they are stored. */
    workDirectory: string;
    clips: Array<Clip>;
    words: Array<TranscriptWord>;
    signal: AbortSignal;
}

interface StoredPoster {
    posterPath: string;
    posterBytes: number;
}

/** A poster that cannot be stored only costs the link preview its image, like a failed frame. */
async function storePoster(
    clip: Clip,
    poster: LocalClipFile | null,
    signal: AbortSignal,
): Promise<StoredPoster | null> {
    if (poster === null) {
        return null;
    }

    try {
        const storage = getFileStorage();
        const posterBytes = await storage.storeLocalFile(poster.storagePath, poster.localPath, {
            signal,
        });
        return { posterPath: poster.storagePath, posterBytes };
    } catch (error) {
        if (signal.aborted === true) {
            throw error;
        }

        logger.warn({ clipId: clip.id, error }, "Could not store the clip poster");
        return null;
    }
}

interface StoredClipFiles {
    video: LocalClipFile;
    poster: StoredPoster | null;
    encodeDurationMs: number;
}

interface ClipToRecord {
    clip: Clip;
    userId: string;
    outputPath: string;
    videoBytes: number;
    signal: AbortSignal;
}

function recordClipFiles(output: ClipToRecord, poster: StoredPoster | null): Promise<void> {
    const { clip, userId, outputPath, videoBytes, signal } = output;
    const outputBytes = videoBytes + (poster?.posterBytes ?? 0);
    const posterPath = poster?.posterPath ?? null;
    const replacedBytes = clip.outputBytes ?? 0;

    signal.throwIfAborted();
    return runVideoStorageTransaction(
        { userId, byteDelta: outputBytes - replacedBytes },
        (transaction) =>
            recordRenderedClip(clip.id, { outputPath, outputBytes, posterPath }, transaction),
    );
}

async function recordWithOptionalPoster(
    output: ClipToRecord,
    poster: StoredPoster | null,
): Promise<StoredPoster | null> {
    // A preview image should never make a video that fits fail the quota check.
    return Effect.runPromise(
        attempt(() => recordClipFiles(output, poster)).pipe(
            Effect.as(poster),
            Effect.catchIf(
                (error) => poster !== null && error instanceof StorageQuotaExceededError,
                () =>
                    Effect.as(
                        attempt(() => recordClipFiles(output, null)),
                        null,
                    ),
            ),
        ),
    );
}

async function removeUnrecordedPoster(clipId: string, poster: StoredPoster | null): Promise<void> {
    if (poster === null) {
        return;
    }

    try {
        await getFileStorage().deleteFile(poster.posterPath);
    } catch (error) {
        logger.warn({ clipId, error }, "Could not remove the unrecorded clip poster");
    }
}

async function storeVideoAndRecord(
    clip: Clip,
    input: RenderPendingClipsInput,
    files: StoredClipFiles,
): Promise<void> {
    const { userId, signal } = input;
    const { video, poster, encodeDurationMs } = files;
    const outputPath = video.storagePath;
    let recordedPoster = poster;

    const { bytes: videoBytes, storageDurationMs } = await storeProcessedVideoFile(
        { key: outputPath, localPath: video.localPath, signal },
        async (storedVideoBytes) => {
            recordedPoster = await recordWithOptionalPoster(
                { clip, userId, outputPath, videoBytes: storedVideoBytes, signal },
                poster,
            );
        },
    );

    if (recordedPoster === null) {
        await removeUnrecordedPoster(clip.id, poster);
    }

    const { STORAGE_DRIVER: storageDriver } = getEnvironment();
    logger.info(
        {
            clipId: clip.id,
            encodeDurationMs,
            storageDurationMs,
            storageDriver,
            outputBytes: videoBytes + (recordedPoster?.posterBytes ?? 0),
        },
        "Clip rendered and stored",
    );
}

function renderAndStoreClip(
    clip: Clip,
    input: RenderPendingClipsInput,
): Effect.Effect<void, unknown> {
    const { localSourcePath, workDirectory, words, signal } = input;
    return Effect.gen(function* () {
        const rendered = yield* attempt(() =>
            renderClip({ clip, localSourcePath, workDirectory, words, signal }),
        );
        const poster = yield* attempt(() => storePoster(clip, rendered.poster, signal));
        const files = {
            video: rendered.video,
            poster,
            encodeDurationMs: rendered.encodeDurationMs,
        };

        // No database row points at this poster if the video cannot be recorded.
        yield* attempt(() => storeVideoAndRecord(clip, input, files)).pipe(
            Effect.tapError(() => attempt(() => removeUnrecordedPoster(clip.id, poster))),
        );
    });
}

/** Returns whether the clip ended up rendered. */
async function renderOneClip(clip: Clip, input: RenderPendingClipsInput): Promise<boolean> {
    const { run, signal } = input;
    const videoId = run.videoId;
    const clipId = clip.id;
    signal.throwIfAborted();

    return Effect.runPromise(
        attempt(() => setClipStatus(clipId, "rendering")).pipe(
            Effect.andThen(renderAndStoreClip(clip, input)),
            Effect.as(true),
            Effect.catch((error) => {
                if (signal.aborted === true) {
                    return Effect.andThen(
                        attempt(() => setClipStatus(clipId, "pending")),
                        Effect.fail(error),
                    );
                }

                // Keep rendering the rest of the batch after a single broken clip.
                logger.error({ clipId, videoId, error }, "Failed to render clip");
                return Effect.as(
                    attempt(() => setClipStatus(clipId, "failed")),
                    false,
                );
            }),
        ),
    );
}

async function renderAll(
    input: RenderPendingClipsInput,
    onProgress: (percent: number) => void,
): Promise<number> {
    const clips = input.clips.filter((clip) => clip.status === "pending");
    const { processingStartedAt } = input.run;
    // Keep an extra clip in flight so storage writes can overlap the next encode.
    const lanes = getClipRenderCapacity().concurrency + 1;
    let readyCount = input.clips.filter((clip) => clip.status === "done").length;
    let finishedCount = 0;

    await runWithConcurrency(clips, lanes, async (clip): Promise<void> => {
        const isRendered = await renderOneClip(clip, input);
        finishedCount += 1;
        onProgress((finishedCount / clips.length) * PERCENT);

        if (isRendered === false) {
            return;
        }

        readyCount += 1;

        if (readyCount === 1 && processingStartedAt !== null) {
            const timeToFirstClipMs = Math.max(0, Date.now() - processingStartedAt.getTime());
            logger.info({ clipId: clip.id, timeToFirstClipMs }, "First clip ready");
        }
    });

    return readyCount;
}

/** Renders the pending clips selected for this run and keeps previously completed outputs. */
export async function renderPendingClips(input: RenderPendingClipsInput): Promise<void> {
    const { run, clips } = input;

    // Also keeps renderAll from dividing by zero when it reports progress.
    if (clips.length === 0) {
        throw new UserFacingError("Nenhum corte foi gerado.");
    }

    const saveProgress = (stagePercent: number): Promise<void> =>
        updateVideoStage(run, "rendering", toOverallPercent("rendering", stagePercent));

    await saveProgress(0);
    const renderedCount = await runWithProgress(
        (onProgress) => renderAll(input, onProgress),
        saveProgress,
    );

    if (renderedCount === 0) {
        throw new UserFacingError("Não foi possível renderizar os cortes. Tente novamente.");
    }
}
