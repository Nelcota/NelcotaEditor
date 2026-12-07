import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import { getUsageSummary, listLibraryClips } from "#/modules/videos/server/library-functions";
import type { ClipOrder } from "#/modules/videos/model/clip-order";
import { LIBRARY_CLIPS_PAGE_SIZE } from "#/modules/videos/model/library-clips-page";
import type { LibraryClipCursor } from "#/modules/videos/model/library-clips-page";
import { VIDEOS_QUERY_KEY } from "#/modules/videos/model/video-queries";

const USAGE_KEY = "usage";
const UNMEASURED_STORAGE_REFETCH_MS = 30_000;
// The first page has no cursor; typed so later pages may carry one.
const FIRST_PAGE: LibraryClipCursor | null = null;
const NEWEST: ClipOrder = "newest";
const BEST: ClipOrder = "best";

/** Maiores notas: the best few, played large above the rest. */
export const HIGHLIGHT_COUNT = 3;

/**
 * Every search of the Cortes tab lives under this key; invalidating it refreshes them all. Under
 * the videos key, so creating, retrying or deleting a video refreshes these too.
 */
export const LIBRARY_CLIPS_QUERY_KEY = [...VIDEOS_QUERY_KEY, "library-clips"];

/** Every clip that matches the search, newest first, a page at a time. */
export function libraryClipsQueryOptions(query: string) {
    return infiniteQueryOptions({
        queryKey: [...LIBRARY_CLIPS_QUERY_KEY, { query, order: NEWEST }],
        queryFn: ({ pageParam }) =>
            listLibraryClips({
                data: { query, order: NEWEST, cursor: pageParam, limit: LIBRARY_CLIPS_PAGE_SIZE },
            }),
        initialPageParam: FIRST_PAGE,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
        // A new search keeps the current clips on screen until its own arrive.
        placeholderData: keepPreviousData,
    });
}

/** The best-scored clips that match the search, out of all of them, not only the loaded pages. */
export function libraryHighlightsQueryOptions(query: string) {
    return queryOptions({
        queryKey: [...LIBRARY_CLIPS_QUERY_KEY, { query, order: BEST, limit: HIGHLIGHT_COUNT }],
        queryFn: () =>
            listLibraryClips({
                data: { query, order: BEST, cursor: FIRST_PAGE, limit: HIGHLIGHT_COUNT },
            }),
        placeholderData: keepPreviousData,
    });
}

export function usageQueryOptions() {
    return queryOptions({
        queryKey: [...VIDEOS_QUERY_KEY, USAGE_KEY],
        queryFn: () => getUsageSummary(),
        refetchInterval: (query) => {
            if (query.state.data?.storage.totalBytes === null) {
                return UNMEASURED_STORAGE_REFETCH_MS;
            }

            return false;
        },
    });
}
