import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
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
    component: FormatsPage,
});
