import { z } from "zod";
import { getSessionUser } from "#/modules/auth/server/get-session-user.server";
import { recordEditorMilestone } from "#/modules/auth/server/record-editor-milestone.server";
import { toDownloadName } from "#/modules/viral-formats/model/edit-download-name";
import { findUserEditFile } from "#/modules/viral-formats/server/edit-queries.server";
import { OWNER_LINK_LIFETIME_SECONDS } from "#/shared/server/file-storage/file-storage";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { HTTP_NOT_FOUND, HTTP_UNAUTHORIZED } from "#/shared/server/http-response";
import { logger } from "#/shared/server/logger.server";

const DOWNLOAD_EXTENSION = ".mp4";
const DOWNLOAD_FLAG_VALUE = "1";

const editIdSchema = z.uuid();

/** GET /api/edits/:editId/file — streams a finished edit to its owner (?download=1 saves it). */
export async function serveEditFile(request: Request, editId: string): Promise<Response> {
    const user = await getSessionUser(request.headers);

    if (user === null) {
        return new Response(null, { status: HTTP_UNAUTHORIZED });
    }

    const editIdResult = editIdSchema.safeParse(editId);

    if (editIdResult.success === false) {
        return new Response(null, { status: HTTP_NOT_FOUND });
    }

    const file = await findUserEditFile(user.id, editIdResult.data);

    if (file === null) {
        return new Response(null, { status: HTTP_NOT_FOUND });
    }

    const headers = new Headers({
        "Content-Type": "video/mp4",
        "Cache-Control": "private, no-cache",
        "X-Content-Type-Options": "nosniff",
    });

    const isDownload = new URL(request.url).searchParams.get("download") === DOWNLOAD_FLAG_VALUE;

    if (isDownload) {
        headers.set(
            "Content-Disposition",
            `attachment; filename="${toDownloadName(file.title, DOWNLOAD_EXTENSION)}"`,
        );
    }

    const response = await getFileStorage().respondWithFile(request, {
        key: file.outputPath,
        headers,
        linkLifetimeSeconds: OWNER_LINK_LIFETIME_SECONDS,
    });

    if (isDownload && request.method === "GET" && (response.ok || response.status === 302)) {
        try {
            await recordEditorMilestone({ userId: user.id, milestone: "first_download" });
        } catch (error) {
            logger.warn({ error, editId }, "Could not measure an edit download");
        }
    }

    return response;
}
