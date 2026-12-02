import { createFileRoute } from "@tanstack/react-router";
import { MoreScreen } from "#/modules/shell/ui/screens/more-screen";

export const Route = createFileRoute("/_app/more")({
    head: () => ({ meta: [{ title: "Mais · Editor Oculto" }] }),
    component: MoreScreen,
});
