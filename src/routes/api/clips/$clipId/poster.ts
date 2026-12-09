import { createFileRoute } from "@tanstack/react-router";
import { serveClipPoster } from "#/modules/clips/server/serve-clip-file.server";
import { handleApiRoute } from "#/shared/server/handle-api-route.server";

export const Route = createFileRoute("/api/clips/$clipId/poster")({
    server: {
        handlers: {
            GET: ({ request, params }) =>
                handleApiRoute("GET /api/clips/$clipId/poster", () =>
                    serveClipPoster(request, params.clipId),
                ),
        },
    },
});
