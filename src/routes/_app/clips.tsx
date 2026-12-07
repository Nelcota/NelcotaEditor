import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ClipsSectionNav } from "#/modules/shell/ui/components/clips-section-nav";
import { clipsSearchSchema } from "#/modules/videos/model/clips-search";
import type { ClipsSearch } from "#/modules/videos/model/clips-search";
import {
    libraryClipsQueryOptions,
    libraryHighlightsQueryOptions,
} from "#/modules/videos/model/library-queries";
import { ClipsScreen } from "#/modules/videos/ui/screens/clips-screen";

export const Route = createFileRoute("/_app/clips")({
    head: () => ({ meta: [{ title: "Meus cortes · Editor Oculto" }] }),
    validateSearch: clipsSearchSchema,
    loaderDeps: ({ search }) => ({ q: search.q }),
    // The same requests the screen makes, so the screen finds them in the cache.
    loader: async ({ context, deps }): Promise<void> => {
        const query = deps.q ?? "";
        const queryClient = context.queryClient;

        await Promise.all([
            queryClient.prefetchInfiniteQuery({
                ...libraryClipsQueryOptions(query),
                staleTime: "static",
            }),
            queryClient.prefetchQuery({
                ...libraryHighlightsQueryOptions(query),
                staleTime: "static",
            }),
        ]);
    },
    component: ClipsRoute,
});

function ClipsRoute(): ReactNode {
    const search = Route.useSearch();
    const navigate = useNavigate();
    const changeSearch = async (next: ClipsSearch): Promise<void> => {
        await navigate({ to: "/clips", search: next, replace: true });
    };

    return (
        <div className="grid min-w-0 gap-6">
            <ClipsSectionNav />
            <ClipsScreen search={search} onSearchChange={changeSearch} />
        </div>
    );
}
