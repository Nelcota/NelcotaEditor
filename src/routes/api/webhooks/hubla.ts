import { createFileRoute } from "@tanstack/react-router";
import { handleHublaWebhook } from "#/modules/billing/server/handle-hubla-webhook.server";
import { handleApiRoute } from "#/shared/server/handle-api-route.server";

export const Route = createFileRoute("/api/webhooks/hubla")({
    server: {
        handlers: {
            POST: ({ request }) =>
                handleApiRoute("POST /api/webhooks/hubla", () => handleHublaWebhook(request)),
        },
    },
});
