import type { VideoProgress } from "#/modules/videos/server/video-progress-functions";
import type { VideoDetails, VideoSummary } from "#/modules/videos/model/video-views";
import { isVideoFinished } from "#/modules/video-records/model/video-status";

function withProgress(video: VideoSummary, progress: VideoProgress | undefined): VideoSummary {
    if (progress === undefined) {
        return video;
    }

    if (
        progress.progressPercent === video.progressPercent &&
        progress.isCancelling === video.isCancelling &&
        progress.readyClipCount === video.readyClipCount
    ) {
        return video;
    }

    return {
        ...video,
        progressPercent: progress.progressPercent,
        isCancelling: progress.isCancelling,
        readyClipCount: progress.readyClipCount,
    };
}

/** The polled numbers written into any list of videos; the same list when nothing moved. */
export function writeVideoProgress(
    list: Array<VideoSummary>,
    progress: Array<VideoProgress>,
): Array<VideoSummary> {
    const progressById = new Map(progress.map((entry) => [entry.id, entry]));
    const merged = list.map((video) => withProgress(video, progressById.get(video.id)));

    if (merged.every((video, index) => video === list[index]) === true) {
        return list;
    }

    return merged;
}

/**
 * The watched list with the polled numbers written in, or null when it must be fetched again: a
 * video finished, moved to another stage (its thumbnail, original and counts change with it) or is
 * gone.
 */
export function mergeVideoProgress(
    list: Array<VideoSummary>,
    watchedIds: Array<string>,
    progress: Array<VideoProgress>,
): Array<VideoSummary> | null {
    const progressById = new Map(progress.map((entry) => [entry.id, entry]));
    const listById = new Map(list.map((video) => [video.id, video]));

    if (
        watchedIds.some(
            (videoId) => progressById.get(videoId)?.status !== listById.get(videoId)?.status,
        ) === true
    ) {
        return null;
    }

    return writeVideoProgress(list, progress);
}

/** The open video's page with the polled numbers written in; the same object when nothing moved. */
export function writeDetailsProgress(
    details: VideoDetails | undefined,
    progress: VideoProgress,
): VideoDetails | undefined {
    if (details === undefined) {
        return undefined;
    }

    const [video] = writeVideoProgress([details.video], [progress]);

    if (video === undefined || video === details.video) {
        return details;
    }

    return { ...details, video };
}

/** A clip finished rendering: a watched video has more ready clips than the list knew. */
export function hasNewReadyClips(
    list: Array<VideoSummary>,
    progress: Array<VideoProgress>,
): boolean {
    const listById = new Map(list.map((video) => [video.id, video]));

    return progress.some((entry) => {
        const video = listById.get(entry.id);

        return video !== undefined && entry.readyClipCount !== video.readyClipCount;
    });
}

/** The watched videos the poll saw finish (done, failed or cancelled). */
export function findFinishedVideoIds(progress: Array<VideoProgress>): Array<string> {
    return progress.filter((entry) => isVideoFinished(entry.status)).map((entry) => entry.id);
}
