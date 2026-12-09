import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { OverviewPeriodDays } from "#/modules/overview/model/overview-period";
import { getOverviewStats } from "#/modules/overview/server/overview-functions";
import { VIDEOS_QUERY_KEY } from "#/modules/videos/model/video-queries";

const OVERVIEW_KEY = "overview";

// Under the videos key, so creating, retrying or deleting a video refreshes the numbers too, and
// so does the layout's progress poll when a video changes stage or a clip comes out.
export function overviewQueryOptions(periodDays: OverviewPeriodDays) {
    return queryOptions({
        queryKey: [...VIDEOS_QUERY_KEY, OVERVIEW_KEY, periodDays],
        queryFn: () => getOverviewStats({ data: { periodDays } }),
        // Switching periods keeps the old numbers on screen (faded) until the new ones arrive.
        placeholderData: keepPreviousData,
    });
}
