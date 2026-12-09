import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { prefetchStudio } from "#/modules/studio/model/prefetch-studio";
import { LazyStudioTab } from "#/modules/studio/ui/screens/lazy-studio-tab";
import { loadVideoPageTitle } from "#/modules/videos/model/load-video-page-title";
import { VideoDetailsScreen } from "#/modules/videos/ui/screens/video-details-screen";
import { VideoNotFoundScreen } from "#/modules/videos/ui/screens/video-not-found-screen";
import { videoPageSearchSchema } from "#/modules/videos/model/video-page-search";

export const Route = createFileRoute("/_app/videos/$videoId")({
    validateSearch: videoPageSearchSchema,
    loaderDeps: ({ search }) => ({ tab: search.tab, clip: search.clip }),
    loader: async ({ context, params, deps }) => {
        const queryClient = context.queryClient;
        const title = await loadVideoPageTitle(queryClient, params.videoId);

        if (deps.tab === "studio") {
            await prefetchStudio(queryClient, params.videoId, deps.clip);
        }

        return { title };
    },
    head: ({ loaderData, match }) => {
        // A missing video keeps the 404 page's title, which the root sets.
        if (match.status === "notFound") {
            return {};
        }

        return { meta: [{ title: `${loaderData?.title ?? "Vídeo"} · Editor Oculto` }] };
    },
    component: VideoDetailsRoute,
    notFoundComponent: VideoNotFoundScreen,
});

function VideoDetailsRoute(): ReactNode {
    const params = Route.useParams();
    const search = Route.useSearch();

    return (
        <VideoDetailsScreen videoId={params.videoId} search={search} StudioTab={LazyStudioTab} />
    );
}
