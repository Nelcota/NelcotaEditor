import { createFileRoute } from "@tanstack/react-router";
import { serveFormatExample } from "#/modules/viral-formats/server/serve-format-example.server";
import { handleApiRoute } from "#/shared/server/handle-api-route.server";

export const Route = createFileRoute("/api/viral-formats/$file")({
    server: {
        handlers: {
            GET: ({ request, params }) =>
                handleApiRoute("GET /api/viral-formats/$file", () =>
                    serveFormatExample(request, params.file),
                ),
        },
    },
});
