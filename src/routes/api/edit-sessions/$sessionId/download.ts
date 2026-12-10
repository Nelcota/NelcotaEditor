import { createFileRoute } from "@tanstack/react-router";
import { serveSessionEditsArchive } from "#/modules/viral-formats/server/serve-session-edits-archive.server";
import { handleApiRoute } from "#/shared/server/handle-api-route.server";

export const Route = createFileRoute("/api/edit-sessions/$sessionId/download")({
    server: {
        handlers: {
            GET: ({ request, params }) =>
                handleApiRoute("GET /api/edit-sessions/$sessionId/download", () =>
                    serveSessionEditsArchive(request, params.sessionId),
                ),
        },
    },
});
