import { downloadZip } from "client-zip";
import { z } from "zod";
import { getSessionUser } from "#/modules/auth/server/get-session-user.server";
import {
    toDownloadName,
    toUniqueDownloadNames,
} from "#/modules/viral-formats/model/edit-download-name";
import { toEditSessionTitle } from "#/modules/viral-formats/model/edit-session";
import { listSessionEditFiles } from "#/modules/viral-formats/server/edit-queries.server";
import { findUserSessionRow } from "#/modules/viral-formats/server/edit-session-queries.server";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { HTTP_NOT_FOUND, HTTP_UNAUTHORIZED } from "#/shared/server/http-response";

const VIDEO_EXTENSION = ".mp4";
const ARCHIVE_EXTENSION = ".zip";

const sessionIdSchema = z.uuid();

interface ArchivedFile {
    name: string;
    key: string;
}

/** Opens each file only when the zip reaches it, so one batch never sits in memory whole. */
async function* readArchivedFiles(
    files: ReadonlyArray<ArchivedFile>,
    signal: AbortSignal,
): AsyncGenerator<{ name: string; input: ReadableStream<Uint8Array> }> {
    const storage = getFileStorage();

    for (const file of files) {
        yield { name: file.name, input: await storage.openFileStream(file.key, { signal }) };
    }
}

/** GET /api/edit-sessions/:sessionId/download: every finished edit of a batch, in one zip. */
export async function serveSessionEditsArchive(
    request: Request,
    sessionId: string,
): Promise<Response> {
    const user = await getSessionUser(request.headers);

    if (user === null) {
        return new Response(null, { status: HTTP_UNAUTHORIZED });
    }

    const sessionIdResult = sessionIdSchema.safeParse(sessionId);

    if (sessionIdResult.success === false) {
        return new Response(null, { status: HTTP_NOT_FOUND });
    }

    const session = await findUserSessionRow(user.id, sessionIdResult.data);

    if (session === null) {
        return new Response(null, { status: HTTP_NOT_FOUND });
    }

    const editFiles = await listSessionEditFiles(user.id, session.id);

    if (editFiles.length === 0) {
        return new Response(null, { status: HTTP_NOT_FOUND });
    }

    const names = toUniqueDownloadNames(
        editFiles.map((file) => file.title),
        VIDEO_EXTENSION,
    );
    const archivedFiles = editFiles.map((file, position) => ({
        name: names[position] ?? toDownloadName(file.title, VIDEO_EXTENSION),
        key: file.outputPath,
    }));
    const archiveName = toDownloadName(
        toEditSessionTitle(session.format, session.number),
        ARCHIVE_EXTENSION,
    );
    const archive = downloadZip(readArchivedFiles(archivedFiles, request.signal));

    return new Response(archive.body, {
        headers: {
            "Content-Type": "application/zip",
            "Content-Disposition": `attachment; filename="${archiveName}"`,
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    });
}
