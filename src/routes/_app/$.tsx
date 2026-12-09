import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageNotFoundScreen } from "#/modules/shell/ui/screens/page-not-found-screen";

// Unknown addresses land here so a signed-in person keeps the sidebar and tab bar on the 404 page.
// The 404 is this route's own: a notFound from beforeLoad, or one handled by a parent's
// notFoundComponent, would replace the app layout instead of rendering inside it.
export const Route = createFileRoute("/_app/$")({
    loader: () => {
        throw notFound();
    },
    notFoundComponent: PageNotFoundScreen,
});
