import { createFileRoute } from "@tanstack/react-router";
import { claudeConnectionQueryOptions } from "#/modules/auth/model/claude-connection-queries";
import { FormatLessonsScreen } from "#/modules/viral-formats/ui/screens/format-lessons-screen";

export const Route = createFileRoute("/_app/lessons")({
    loader: async ({ context }): Promise<void> => {
        await context.queryClient.ensureQueryData(claudeConnectionQueryOptions());
    },
    head: () => ({ meta: [{ title: "Aulas · Editor Oculto" }] }),
    component: FormatLessonsScreen,
});
