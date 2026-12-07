import { Outlet, createFileRoute, useMatchRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { myTicketsQueryOptions } from "#/modules/support/model/support-queries";
import { SupportInboxScreen } from "#/modules/support/ui/screens/support-inbox-screen";

export const Route = createFileRoute("/_app/support")({
    loader: async ({ context }): Promise<void> => {
        await context.queryClient.prefetchInfiniteQuery({
            ...myTicketsQueryOptions(),
            staleTime: "static",
        });
    },
    component: SupportRoute,
});

function SupportRoute(): ReactNode {
    const matchRoute = useMatchRoute();
    const isListOnly = matchRoute({ to: "/support" }) !== false;

    return <SupportInboxScreen pane={<Outlet />} isPaneOpen={isListOnly === false} />;
}
