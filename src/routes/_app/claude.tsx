import { createFileRoute } from "@tanstack/react-router";
import { ClaudeConnectionScreen } from "#/modules/viral-formats/ui/screens/claude-connection-screen";

export const Route = createFileRoute("/_app/claude")({
    head: () => ({ meta: [{ title: "Conexão com o seu editor · Editor Oculto" }] }),
    component: ClaudeConnectionScreen,
});
