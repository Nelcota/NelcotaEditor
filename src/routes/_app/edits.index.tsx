import { createFileRoute } from "@tanstack/react-router";
import { myEditHistoryQueryOptions } from "#/modules/viral-formats/model/edit-session-queries";
import { EditsScreen } from "#/modules/viral-formats/ui/screens/edits-screen";

export const Route = createFileRoute("/_app/edits/")({
    head: () => ({ meta: [{ title: "Minhas edições · Editor Oculto" }] }),
    loader: async ({ context }): Promise<void> => {
        await context.queryClient.prefetchQuery({
            ...myEditHistoryQueryOptions(),
            staleTime: "static",
        });
    },
    component: EditsScreen,
});
