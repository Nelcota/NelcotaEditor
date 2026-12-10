import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { editLibrarySearchSchema } from "#/modules/viral-formats/model/edit-library";
import { myEditHistoryQueryOptions } from "#/modules/viral-formats/model/edit-session-queries";
import { EditsScreen } from "#/modules/viral-formats/ui/screens/edits-screen";

export const Route = createFileRoute("/_app/edits/")({
    validateSearch: editLibrarySearchSchema,
    head: () => ({ meta: [{ title: "Minhas edições · Editor Oculto" }] }),
    loader: async ({ context }): Promise<void> => {
        await context.queryClient.prefetchQuery({
            ...myEditHistoryQueryOptions(),
            staleTime: "static",
        });
    },
    component: EditsRoute,
});

function EditsRoute(): ReactNode {
    const search = Route.useSearch();

    return <EditsScreen selectedEditId={search.edit ?? null} />;
}
