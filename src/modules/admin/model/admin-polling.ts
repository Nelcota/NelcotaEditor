// Statuses move while the admin watches, but the overview counts every user, video and clip on each
// refresh, so a minute is enough; hidden tabs never poll (React Query's default), and coming back to
// the tab refetches stale data.
const ADMIN_REFRESH_MILLISECONDS = 60 * 1000;

/** Kept apart from the query options so tests can read it without loading the server functions. */
export const ADMIN_POLLING_OPTIONS = {
    refetchInterval: ADMIN_REFRESH_MILLISECONDS,
};

/**
 * An infinite list refetches every page it holds on each poll, so the poll keeps to the first page:
 * new tickets land there, and an admin who scrolled further already reads older ones.
 */
export function pollFirstPageOnly(loadedPageCount: number): number | false {
    if (loadedPageCount > 1) {
        return false;
    }

    return ADMIN_REFRESH_MILLISECONDS;
}
