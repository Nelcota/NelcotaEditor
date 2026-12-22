import { createFileRoute, redirect } from "@tanstack/react-router";
import { AdminLayout } from "#/modules/admin/ui/screens/admin-layout";
import { PageNotFoundScreen } from "#/modules/shell/ui/screens/page-not-found-screen";

// Hiding the pages is only for the person's convenience: every admin server function checks the
// role again on the server.
export const Route = createFileRoute("/_app/admin")({
    beforeLoad: ({ context }) => {
        if (context.user.isAdmin === false) {
            throw redirect({ to: "/", replace: true });
        }
    },
    head: ({ matches }) => {
        if (matches.some((match) => match.status === "notFound")) {
            return {};
        }

        return { meta: [{ title: "Admin · Editor Oculto" }] };
    },
    notFoundComponent: PageNotFoundScreen,
    component: AdminLayout,
});
