import { createFileRoute } from "@tanstack/react-router";
import { ConversationPlaceholder } from "#/modules/support/ui/components/conversation-placeholder";

export const Route = createFileRoute("/_app/support/")({
    head: () => ({ meta: [{ title: "Suporte · Editor Oculto" }] }),
    component: ConversationPlaceholder,
});
