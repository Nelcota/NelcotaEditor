import {
    and,
    asc,
    desc,
    eq,
    exists,
    inArray,
    isNull,
    lte,
    ne,
    notExists,
    notInArray,
    sql,
} from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { db } from "#/db/database.server";
import { videos } from "#/modules/video-records/video-records.schema";
import {
    MAX_LISTED_SESSIONS,
    MAX_QUEUED_SESSIONS_FOR_CLAUDE,
    MAX_SESSION_NOTES,
    MAX_SESSION_VIDEOS,
    UNUSABLE_VIDEO_STATUSES,
    toEditSessionTitle,
    toFormatName,
} from "#/modules/viral-formats/model/edit-session";
import type {
    EditSessionSummary,
    EditSessionView,
    EditWorkspace,
    EditWorkspaceSummary,
    QueuedEditSession,
    SessionNote,
    SessionVideo,
} from "#/modules/viral-formats/model/edit-session";
import {
    listFormatAssets,
    listQueuedFormatAssets,
} from "#/modules/viral-formats/server/edit-format-assets.server";
import type { BatchCover, EditHistory } from "#/modules/viral-formats/model/edit-history";
import {
    listBatchEdits,
    listSessionEdits,
    listUserLooseEdits,
} from "#/modules/viral-formats/server/edit-queries.server";
import { toEditSessionStage } from "#/modules/viral-formats/model/edit-session-stage";
import type { EditStatus } from "#/modules/viral-formats/model/edit-status";
import {
    editSessionNotes,
    editSessionVideos,
    editSessions,
    edits,
} from "#/modules/viral-formats/viral-formats.schema";

/** The videos module serves the frame to its owner; null until the worker took one. */
function toThumbnailUrl(videoId: string, thumbnailPath: string | null): string | null {
    if (thumbnailPath === null) {
        return null;
    }

    return `/api/videos/${videoId}/thumbnail`;
}

type SessionRow = Pick<
    typeof editSessions.$inferSelect,
    "id" | "format" | "number" | "status" | "createdAt" | "claudeReceivedAt"
>;

const SESSION_COLUMNS = {
    id: editSessions.id,
    format: editSessions.format,
    number: editSessions.number,
    status: editSessions.status,
    createdAt: editSessions.createdAt,
    claudeReceivedAt: editSessions.claudeReceivedAt,
};

type VideoProgress = { hasFailed: boolean; editStatus: EditStatus | null };

function toSummary(row: SessionRow, progress: ReadonlyArray<VideoProgress>): EditSessionSummary {
    return {
        id: row.id,
        title: toEditSessionTitle(row.format, row.number),
        format: row.format,
        status: row.status,
        stage: toEditSessionStage({
            status: row.status,
            claudeReceivedAt: row.claudeReceivedAt,
            videos: progress,
        }),
        videoCount: progress.length,
        createdAt: row.createdAt.toISOString(),
    };
}

/** The person's latest batches with how many raw videos each holds, newest first. */
async function listPreviousBatches(
    userId: string,
    session: SessionRow,
): Promise<Array<EditSessionSummary>> {
    const rows = await db
        .select(SESSION_COLUMNS)
        .from(editSessions)
        .where(
            and(
                eq(editSessions.userId, userId),
                eq(editSessions.format, session.format),
                ne(editSessions.id, session.id),
            ),
        )
        .orderBy(desc(editSessions.createdAt))
        .limit(MAX_LISTED_SESSIONS);

    if (rows.length === 0) {
        return [];
    }

    const progress = await listVideoProgress(rows.map((row) => row.id));
    return rows.map((row) => toSummary(row, progress.get(row.id) ?? []));
}

async function listVideoProgress(
    sessionIds: Array<string>,
): Promise<Map<string, Array<VideoProgress>>> {
    const latestEdit = db
        .select({ status: edits.status })
        .from(edits)
        .where(
            and(
                eq(edits.sessionId, editSessionVideos.sessionId),
                eq(edits.videoId, editSessionVideos.videoId),
            ),
        )
        .orderBy(desc(edits.createdAt), desc(edits.id))
        .limit(1)
        .as("latest_edit");
    const rows = await db
        .select({
            sessionId: editSessionVideos.sessionId,
            videoStatus: videos.status,
            editStatus: latestEdit.status,
        })
        .from(editSessionVideos)
        .innerJoin(videos, eq(videos.id, editSessionVideos.videoId))
        .leftJoinLateral(latestEdit, sql`true`)
        .where(inArray(editSessionVideos.sessionId, sessionIds));
    const progress = new Map<string, Array<VideoProgress>>();

    for (const row of rows) {
        const sessionProgress = progress.get(row.sessionId) ?? [];
        sessionProgress.push({
            hasFailed: row.videoStatus === "failed" || row.videoStatus === "cancelled",
            editStatus: row.editStatus,
        });
        progress.set(row.sessionId, sessionProgress);
    }

    return progress;
}

export async function listUserEditWorkspaces(userId: string): Promise<Array<EditWorkspaceSummary>> {
    const rows = await db
        .selectDistinctOn([editSessions.format], {
            ...SESSION_COLUMNS,
            workspaceId: sql<string>`first_value(${editSessions.id}) over (
                partition by ${editSessions.format} order by ${editSessions.number}
            )`,
        })
        .from(editSessions)
        .where(eq(editSessions.userId, userId))
        .orderBy(asc(editSessions.format), desc(editSessions.number));

    if (rows.length === 0) {
        return [];
    }

    const progress = await listVideoProgress(rows.map((row) => row.id));
    return rows.map((row) => ({
        id: row.workspaceId,
        format: row.format,
        title: toFormatName(row.format),
        stage: toSummary(row, progress.get(row.id) ?? []).stage,
    }));
}

async function listBatchCovers(sessionIds: Array<string>): Promise<Map<string, Array<BatchCover>>> {
    const covers = new Map<string, Array<BatchCover>>();

    if (sessionIds.length === 0) {
        return covers;
    }

    const rows = await db
        .select({
            sessionId: editSessionVideos.sessionId,
            videoId: videos.id,
            thumbnailPath: videos.thumbnailPath,
        })
        .from(editSessionVideos)
        .innerJoin(videos, eq(videos.id, editSessionVideos.videoId))
        .where(inArray(editSessionVideos.sessionId, sessionIds))
        .orderBy(asc(editSessionVideos.createdAt), asc(editSessionVideos.videoId));

    for (const row of rows) {
        const sessionCovers = covers.get(row.sessionId) ?? [];
        sessionCovers.push({
            videoId: row.videoId,
            thumbnailUrl: toThumbnailUrl(row.videoId, row.thumbnailPath),
        });
        covers.set(row.sessionId, sessionCovers);
    }

    return covers;
}

/** Minhas edições: the person's latest batches with their edits, and the edits with no batch. */
export async function listUserEditHistory(userId: string): Promise<EditHistory> {
    const rows = await db
        .select({
            ...SESSION_COLUMNS,
            workspaceId: sql<string>`first_value(${editSessions.id}) over (
                partition by ${editSessions.format} order by ${editSessions.number}
            )`,
        })
        .from(editSessions)
        .where(eq(editSessions.userId, userId))
        .orderBy(desc(editSessions.createdAt))
        .limit(MAX_LISTED_SESSIONS);
    const sessionIds = rows.map((row) => row.id);
    const [progress, batchEdits, looseEdits, covers] = await Promise.all([
        listVideoProgress(sessionIds),
        listBatchEdits(userId, sessionIds),
        listUserLooseEdits(userId),
        listBatchCovers(sessionIds),
    ]);

    return {
        batches: rows.map((row) => ({
            ...toSummary(row, progress.get(row.id) ?? []),
            workspaceId: row.workspaceId,
            edits: batchEdits.get(row.id) ?? [],
            covers: covers.get(row.id) ?? [],
        })),
        looseEdits,
    };
}

/** Another person's batch and a missing one answer the same: null. */
export async function findUserSessionRow(
    userId: string,
    sessionId: string,
): Promise<SessionRow | null> {
    const rows = await db
        .select(SESSION_COLUMNS)
        .from(editSessions)
        .where(and(eq(editSessions.id, sessionId), eq(editSessions.userId, userId)))
        .limit(1);

    return rows[0] ?? null;
}

async function listSessionVideos(sessionId: string): Promise<Array<SessionVideo>> {
    const rows = await db
        .select({
            id: videos.id,
            title: videos.title,
            status: videos.status,
            progressPercent: videos.progressPercent,
            durationSeconds: videos.durationSeconds,
            sourceBytes: videos.sourceBytes,
            thumbnailPath: videos.thumbnailPath,
        })
        .from(editSessionVideos)
        .innerJoin(videos, eq(videos.id, editSessionVideos.videoId))
        .where(eq(editSessionVideos.sessionId, sessionId))
        .orderBy(asc(editSessionVideos.createdAt))
        .limit(MAX_SESSION_VIDEOS);

    return rows.map(({ thumbnailPath, ...row }) => ({
        ...row,
        thumbnailUrl: toThumbnailUrl(row.id, thumbnailPath),
        isReady: row.status === "done",
        hasFailed: row.status === "failed" || row.status === "cancelled",
    }));
}

async function listSessionNotes(sessionId: string): Promise<Array<SessionNote>> {
    const rows = await db
        .select({
            id: editSessionNotes.id,
            body: editSessionNotes.body,
            createdAt: editSessionNotes.createdAt,
        })
        .from(editSessionNotes)
        .where(eq(editSessionNotes.sessionId, sessionId))
        .orderBy(asc(editSessionNotes.createdAt))
        .limit(MAX_SESSION_NOTES);

    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

/** One batch of the person's with its videos, adjustments and the edits made from it. */
export async function findUserEditSession(
    userId: string,
    sessionId: string,
): Promise<EditSessionView | null> {
    const session = await findUserSessionRow(userId, sessionId);

    if (session === null) {
        return null;
    }

    const [sessionVideos, notes, sessionEdits] = await Promise.all([
        listSessionVideos(sessionId),
        listSessionNotes(sessionId),
        listSessionEdits(userId, sessionId),
    ]);

    const statuses = new Map(sessionEdits.map((edit) => [edit.videoId, edit.status]));
    const progress = sessionVideos.map((video) => ({
        hasFailed: video.hasFailed,
        editStatus: statuses.get(video.id) ?? null,
    }));

    return {
        ...toSummary(session, progress),
        videos: sessionVideos,
        notes,
        edits: sessionEdits,
    };
}

export async function findUserEditWorkspace(
    userId: string,
    sessionId: string,
    batchId?: string,
): Promise<EditWorkspace | null> {
    const requested = await findUserSessionRow(userId, batchId ?? sessionId);

    if (requested === null) {
        return null;
    }

    const rows = await db
        .select(SESSION_COLUMNS)
        .from(editSessions)
        .where(and(eq(editSessions.userId, userId), eq(editSessions.format, requested.format)))
        .orderBy(asc(editSessions.number))
        .limit(1);
    const workspace = rows[0];

    if (workspace === undefined || (batchId !== undefined && workspace.id !== sessionId)) {
        return null;
    }

    const selected = await selectWorkspaceBatch(
        userId,
        requested,
        batchId !== undefined || workspace.id !== requested.id,
    );
    const [session, previousBatches, formatNotes, assets] = await Promise.all([
        findUserEditSession(userId, selected.id),
        listPreviousBatches(userId, selected),
        listFormatNotes(userId, selected),
        listFormatAssets(userId, selected.format),
    ]);

    if (session === null) {
        return null;
    }

    return {
        ...session,
        workspaceId: workspace.id,
        title: toFormatName(session.format),
        previousBatches,
        formatNotes,
        assets,
    };
}

async function selectWorkspaceBatch(
    userId: string,
    requested: SessionRow,
    isSpecificBatch: boolean,
): Promise<SessionRow> {
    if (isSpecificBatch) {
        return requested;
    }

    const rows = await db
        .select(SESSION_COLUMNS)
        .from(editSessions)
        .where(and(eq(editSessions.userId, userId), eq(editSessions.format, requested.format)))
        .orderBy(desc(editSessions.number))
        .limit(1);

    return rows[0] ?? requested;
}

async function listFormatNotes(userId: string, batch: SessionRow): Promise<Array<SessionNote>> {
    const rows = await db
        .select({
            id: editSessionNotes.id,
            body: editSessionNotes.body,
            createdAt: editSessionNotes.createdAt,
        })
        .from(editSessionNotes)
        .innerJoin(editSessions, eq(editSessions.id, editSessionNotes.sessionId))
        .where(
            and(
                eq(editSessions.userId, userId),
                eq(editSessions.format, batch.format),
                lte(editSessions.number, batch.number),
            ),
        )
        .orderBy(desc(editSessionNotes.createdAt), desc(editSessionNotes.id))
        .limit(MAX_SESSION_NOTES);

    return rows.toReversed().map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

/**
 * A queued batch still has work for Claude while one of its usable videos has no edit from it
 * that has not failed: a plan that fails to render goes back to Claude to be corrected.
 * Batches Claude finished leave the queue, so they never hold its few places.
 */
function hasVideoLeftToEdit(): SQL {
    const editOfVideo = db
        .select({ found: sql`1` })
        .from(edits)
        .where(
            and(
                eq(edits.sessionId, editSessions.id),
                eq(edits.videoId, editSessionVideos.videoId),
                ne(edits.status, "failed"),
            ),
        );

    return exists(
        db
            .select({ found: sql`1` })
            .from(editSessionVideos)
            .innerJoin(videos, eq(videos.id, editSessionVideos.videoId))
            .where(
                and(
                    eq(editSessionVideos.sessionId, editSessions.id),
                    notInArray(videos.status, [...UNUSABLE_VIDEO_STATUSES]),
                    notExists(editOfVideo),
                ),
            ),
    );
}

/**
 * The person's batches with videos left to edit, oldest first, each with its adjustments and
 * its usable videos. A video counts as edited once an edit of it from the batch has not failed.
 */
export async function listQueuedEditSessions(userId: string): Promise<Array<QueuedEditSession>> {
    const rows = await db
        .select(SESSION_COLUMNS)
        .from(editSessions)
        .where(
            and(
                eq(editSessions.userId, userId),
                eq(editSessions.status, "queued"),
                hasVideoLeftToEdit(),
            ),
        )
        .orderBy(asc(editSessions.createdAt))
        .limit(MAX_QUEUED_SESSIONS_FOR_CLAUDE);
    const sessions = await Promise.all(
        rows.map(async (row) => {
            const [session, formatNotes, assets] = await Promise.all([
                findUserEditSession(userId, row.id),
                listFormatNotes(userId, row),
                listQueuedFormatAssets(userId, row.format),
            ]);

            if (session === null) {
                return null;
            }

            return { ...session, formatNotes, assets };
        }),
    );

    return sessions
        .filter((session) => session !== null)
        .map((session) => {
            const editedVideoIds = new Set(
                session.edits
                    .filter((edit) => edit.status !== "failed")
                    .map((edit) => edit.videoId),
            );

            return {
                sessionId: session.id,
                title: session.title,
                format: session.format,
                adjustments: session.formatNotes.map((note) => note.body),
                assets: session.assets,
                videos: session.videos
                    .filter((video) => video.hasFailed === false)
                    .map((video) => ({
                        videoId: video.id,
                        title: video.title,
                        durationSeconds: video.durationSeconds,
                        isTranscribed: video.isReady,
                        hasEdit: editedVideoIds.has(video.id),
                    })),
            };
        });
}

/** Marks only batches actually returned by the authenticated Claude tool. */
export async function markClaudeReceived(userId: string, sessionIds: Array<string>): Promise<void> {
    if (sessionIds.length === 0) {
        return;
    }

    await db
        .update(editSessions)
        .set({ claudeReceivedAt: sql`now()` })
        .where(
            and(
                eq(editSessions.userId, userId),
                inArray(editSessions.id, sessionIds),
                isNull(editSessions.claudeReceivedAt),
            ),
        );
}
