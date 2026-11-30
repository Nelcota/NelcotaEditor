import { createFileRoute } from "@tanstack/react-router";
import { handleHotmartWebhook } from "#/modules/billing/server/handle-hotmart-webhook.server";
import { handleApiRoute } from "#/shared/server/handle-api-route.server";

export const Route = createFileRoute("/api/webhooks/hotmart")({
    server: {
        handlers: {
            POST: ({ request }) =>
                handleApiRoute("POST /api/webhooks/hotmart", () => handleHotmartWebhook(request)),
        },
    },
});
