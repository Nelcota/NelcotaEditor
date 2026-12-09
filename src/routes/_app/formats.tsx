import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { claudeConnectionQueryOptions } from "#/modules/auth/model/claude-connection-queries";
import {
    myEditorAccessQueryOptions,
    myHublaAccessQueryOptions,
    mySubscriptionQueryOptions,
} from "#/modules/billing/model/subscription-queries";
import { SubscriptionPanel } from "#/modules/billing/ui/components/subscription-panel";
import { formatsSearchSchema } from "#/modules/viral-formats/model/formats-search";
import { FormatsScreen } from "#/modules/viral-formats/ui/screens/formats-screen";

function FormatsPage(): ReactNode {
    const search = Route.useSearch();

    return (
        <FormatsScreen
            shownFormatId={search.format ?? null}
            subscriptionPanel={<SubscriptionPanel />}
        />
    );
}

export const Route = createFileRoute("/_app/formats")({
    head: () => ({ meta: [{ title: "Formatos Virais · Editor Oculto" }] }),
    validateSearch: formatsSearchSchema,
    // The Claude connection, the subscription panel and the choose button's access check.
    loader: async ({ context }): Promise<void> => {
        const queryClient = context.queryClient;

        await Promise.all([
            queryClient.prefetchQuery({ ...claudeConnectionQueryOptions(), staleTime: "static" }),
            queryClient.prefetchQuery({ ...mySubscriptionQueryOptions(), staleTime: "static" }),
            queryClient.prefetchQuery({ ...myHublaAccessQueryOptions(), staleTime: "static" }),
            queryClient.prefetchQuery({ ...myEditorAccessQueryOptions(), staleTime: "static" }),
        ]);
    },
    component: FormatsPage,
});
