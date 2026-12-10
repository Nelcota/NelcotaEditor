import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "#/db/database.server";
import { MAX_SESSION_VIDEOS } from "#/modules/viral-formats/model/edit-session";
import { MAX_LISTED_EDITS } from "#/modules/viral-formats/model/edit-view";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import { edits } from "#/modules/viral-formats/viral-formats.schema";

const EDIT_VIEW_COLUMNS = {
    id: edits.id,
    videoId: edits.videoId,
    title: edits.title,
    format: edits.format,
    status: edits.status,
    errorMessage: edits.errorMessage,
    createdAt: edits.createdAt,
};

type EditViewRow = Omit<EditView, "createdAt"> & { createdAt: Date };

function toEditView(row: EditViewRow): EditView {
    return { ...row, createdAt: row.createdAt.toISOString() };
}

/** The person's latest edits, newest first. */
export async function listUserEdits(userId: string): Promise<Array<EditView>> {
    const rows = await db
        .select(EDIT_VIEW_COLUMNS)
        .from(edits)
        .where(eq(edits.userId, userId))
        .orderBy(desc(edits.createdAt))
        .limit(MAX_LISTED_EDITS);

    return rows.map(toEditView);
}

/** The person's latest edits that came from no batch, newest first. */
export async function listUserLooseEdits(userId: string): Promise<Array<EditView>> {
    const rows = await db
        .select(EDIT_VIEW_COLUMNS)
        .from(edits)
        .where(and(eq(edits.userId, userId), isNull(edits.sessionId)))
        .orderBy(desc(edits.createdAt))
        .limit(MAX_LISTED_EDITS);

    return rows.map(toEditView);
}

/** The latest edit of each video in these batches of the person's, grouped by batch. */
export async function listBatchEdits(
    userId: string,
    sessionIds: ReadonlyArray<string>,
): Promise<Map<string, Array<EditView>>> {
    const editsBySession = new Map<string, Array<EditView>>();

    if (sessionIds.length === 0) {
        return editsBySession;
    }

    const rows = await db
        .selectDistinctOn([edits.sessionId, edits.videoId], {
            ...EDIT_VIEW_COLUMNS,
            sessionId: edits.sessionId,
        })
        .from(edits)
        .where(and(eq(edits.userId, userId), inArray(edits.sessionId, [...sessionIds])))
        .orderBy(edits.sessionId, edits.videoId, desc(edits.createdAt), desc(edits.id))
        .limit(sessionIds.length * MAX_SESSION_VIDEOS);

    for (const { sessionId, ...row } of rows.toSorted(
        (left, right) => left.createdAt.getTime() - right.createdAt.getTime(),
    )) {
        if (sessionId === null) {
            continue;
        }

        const sessionEdits = editsBySession.get(sessionId) ?? [];
        sessionEdits.push(toEditView(row));
        editsBySession.set(sessionId, sessionEdits);
    }

    return editsBySession;
}

/** Another person's edit and a missing one answer the same: null. */
export async function findUserEdit(userId: string, editId: string): Promise<EditView | null> {
    const rows = await db
        .select(EDIT_VIEW_COLUMNS)
        .from(edits)
        .where(and(eq(edits.id, editId), eq(edits.userId, userId)))
        .limit(1);
    const row = rows[0];

    if (row === undefined) {
        return null;
    }

    return toEditView(row);
}

/** The stored file of a finished edit of the person's, for the download route. */
export async function findUserEditFile(
    userId: string,
    editId: string,
): Promise<{ title: string; outputPath: string } | null> {
    const rows = await db
        .select({ title: edits.title, outputPath: edits.outputPath })
        .from(edits)
        .where(and(eq(edits.id, editId), eq(edits.userId, userId), eq(edits.status, "done")))
        .limit(1);
    const row = rows[0];

    if (row === undefined || row.outputPath === null) {
        return null;
    }

    return { title: row.title, outputPath: row.outputPath };
}

/** The edits Claude made from one batch of the person's, oldest first like the batch. */
export async function listSessionEdits(
    userId: string,
    sessionId: string,
): Promise<Array<EditView>> {
    const rows = await db
        .selectDistinctOn([edits.videoId], EDIT_VIEW_COLUMNS)
        .from(edits)
        .where(and(eq(edits.userId, userId), eq(edits.sessionId, sessionId)))
        .orderBy(edits.videoId, desc(edits.createdAt), desc(edits.id))
        .limit(MAX_LISTED_EDITS);

    return rows
        .map(toEditView)
        .toSorted((left, right) => left.createdAt.localeCompare(right.createdAt));
}

export interface SessionEditFile {
    title: string;
    outputPath: string;
}

/** The finished file of each raw video's latest edit in the person's batch, oldest first. */
export async function listSessionEditFiles(
    userId: string,
    sessionId: string,
): Promise<Array<SessionEditFile>> {
    const rows = await db
        .selectDistinctOn([edits.videoId], {
            title: edits.title,
            status: edits.status,
            outputPath: edits.outputPath,
            createdAt: edits.createdAt,
        })
        .from(edits)
        .where(and(eq(edits.userId, userId), eq(edits.sessionId, sessionId)))
        .orderBy(edits.videoId, desc(edits.createdAt), desc(edits.id))
        .limit(MAX_SESSION_VIDEOS);
    const files: Array<SessionEditFile> = [];

    for (const row of rows.toSorted(
        (left, right) => left.createdAt.getTime() - right.createdAt.getTime(),
    )) {
        if (row.status === "done" && row.outputPath !== null) {
            files.push({ title: row.title, outputPath: row.outputPath });
        }
    }

    return files;
}
