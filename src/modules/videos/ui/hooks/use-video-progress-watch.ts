import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { getVideoProgress } from "#/modules/videos/server/video-progress-functions";
import type { VideoProgress } from "#/modules/videos/server/video-progress-functions";
import type { VideoListPage } from "#/modules/videos/model/video-list-page";
import type { VideoSummary } from "#/modules/videos/model/video-views";
import {
    findFinishedVideoIds,
    hasNewReadyClips,
    mergeVideoProgress,
    writeDetailsProgress,
    writeVideoProgress,
} from "#/modules/videos/model/merge-video-progress";
import {
    PROGRESS_KEY_SEGMENT,
    VIDEOS_QUERY_KEY,
    VIDEO_LIST_QUERY_KEY,
    invalidateAfterClipsReady,
    invalidateFinishedStudios,
    invalidateVideoQueries,
    pollWhileProcessing,
    videoDetailsQueryOptions,
    workingVideosQueryOptions,
} from "#/modules/videos/model/video-queries";

function writeProgressIntoPages(
    pages: InfiniteData<VideoListPage> | undefined,
    progress: Array<VideoProgress>,
): InfiniteData<VideoListPage> | undefined {
    if (pages === undefined) {
        return undefined;
    }

    return {
        ...pages,
        pages: pages.pages.map((page) => ({
            ...page,
            items: writeVideoProgress(page.items, progress),
        })),
    };
}

/** The polled numbers into the watched list, every page of the Vídeos list and the open video. */
function writeProgressIntoCaches(
    queryClient: QueryClient,
    merged: Array<VideoSummary>,
    progress: Array<VideoProgress>,
): void {
    queryClient.setQueryData(workingVideosQueryOptions().queryKey, merged);
    queryClient.setQueriesData<InfiniteData<VideoListPage>>(
        { queryKey: VIDEO_LIST_QUERY_KEY },
        (pages) => writeProgressIntoPages(pages, progress),
    );

    for (const entry of progress) {
        queryClient.setQueryData(videoDetailsQueryOptions(entry.id).queryKey, (details) =>
            writeDetailsProgress(details, entry),
        );
    }
}

/**
 * The one poll of the videos at work: writes the moving numbers in, and refreshes what a stage
 * change or a newly ready clip changes (the open video, the Painel, the library, the space used
 * and, once a render ends, the Studio's clip state).
 */
async function syncVideoQueries(
    queryClient: QueryClient,
    watchedIds: Array<string>,
    progress: Array<VideoProgress>,
): Promise<void> {
    const working = queryClient.getQueryData(workingVideosQueryOptions().queryKey);

    if (working === undefined) {
        return;
    }

    const merged = mergeVideoProgress(working, watchedIds, progress);

    if (merged === null) {
        await Promise.all([
            invalidateVideoQueries(queryClient),
            invalidateFinishedStudios(queryClient, findFinishedVideoIds(progress)),
        ]);
        return;
    }

    writeProgressIntoCaches(queryClient, merged, progress);

    if (hasNewReadyClips(working, progress) === true) {
        await invalidateAfterClipsReady(queryClient);
    }
}

function toProgress(video: VideoSummary): VideoProgress {
    return {
        id: video.id,
        title: video.title,
        status: video.status,
        progressPercent: video.progressPercent,
        isCancelling: video.isCancelling,
        readyClipCount: video.readyClipCount,
    };
}

/**
 * The last poll, finished videos included, plus the videos that started since: a video that
 * finishes leaves the watched list on the refetch its own poll causes, yet its "Pronto" must be heard.
 */
function combineProgress(
    polled: Array<VideoProgress>,
    watched: Array<VideoSummary>,
): Array<VideoProgress> {
    const polledIds = new Set(polled.map((entry) => entry.id));
    const started = watched.filter((video) => polledIds.has(video.id) === false);

    return [...polled, ...started.map(toProgress)];
}

/**
 * Polls the videos still in progress while any is, at the pace their stage calls for, and keeps
 * every list current. Returns the latest numbers, a finished video's last stage included.
 */
export function useVideoProgressWatch(): {
    progress: Array<VideoProgress>;
    hasSyncIssue: boolean;
} {
    const queryClient = useQueryClient();
    const workingQuery = useQuery(workingVideosQueryOptions());
    const watched = workingQuery.data ?? [];
    const watchedIds = watched.map((video) => video.id);
    const progressQuery = useQuery({
        // One key whatever is watched: a poll that finishes a video refetches the watched list
        // before it resolves, and a key made of the ids would store its result where no one looks.
        queryKey: [...VIDEOS_QUERY_KEY, PROGRESS_KEY_SEGMENT],
        queryFn: async (): Promise<Array<VideoProgress>> => {
            const progress = await getVideoProgress({ data: { videoIds: watchedIds } });
            await syncVideoQueries(queryClient, watchedIds, progress);
            return progress;
        },
        enabled: watchedIds.length > 0,
        // The list just brought these numbers; the first poll waits one interval.
        initialData: () => watched.map(toProgress),
        initialDataUpdatedAt: workingQuery.dataUpdatedAt,
        staleTime: Number.POSITIVE_INFINITY,
        refetchInterval: pollWhileProcessing(watched.map((video) => video.status)),
    });

    return {
        progress: combineProgress(progressQuery.data ?? [], watched),
        hasSyncIssue:
            workingQuery.failureCount > 0 ||
            workingQuery.isPaused === true ||
            (watchedIds.length > 0 &&
                (progressQuery.failureCount > 0 || progressQuery.isPaused === true)),
    };
}
