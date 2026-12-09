import { createFileRoute } from "@tanstack/react-router";
import { dashboardSearchSchema } from "#/modules/videos/model/dashboard-search";
import { ALL_FILTER } from "#/modules/videos/model/video-list-filter";
import { videoListQueryOptions } from "#/modules/videos/model/video-queries";
import { DEFAULT_VIDEO_SORT } from "#/modules/videos/model/video-sort";
import { DashboardScreen } from "#/modules/videos/ui/screens/dashboard-screen";

export const Route = createFileRoute("/_app/videos/")({
    head: () => ({ meta: [{ title: "Vídeos · Editor Oculto" }] }),
    validateSearch: dashboardSearchSchema,
    loaderDeps: ({ search }) => ({ status: search.status }),
    // The list's first page as the screen first asks for it: no search, the address's filter.
    loader: async ({ context, deps }): Promise<void> => {
        await context.queryClient.prefetchInfiniteQuery({
            ...videoListQueryOptions({
                query: "",
                filter: deps.status ?? ALL_FILTER,
                sort: DEFAULT_VIDEO_SORT,
            }),
            staleTime: "static",
        });
    },
    component: DashboardScreen,
});
