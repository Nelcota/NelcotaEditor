import { runWithConcurrency } from "#/shared/server/run-with-concurrency.server";
import { runQueries } from "#/shared/server/run-queries.server";
import { attempt } from "#/shared/server/attempt.server";
import {
    and,
    asc,
    desc,
    eq,
    exists,
    inArray,
    isNull,
    lte,
    max,
    min,
    ne,
    notExists,
    notInArray,
    or,
    sql,
} from "drizzle-orm";
import type { SQL, SQLWrapper } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "#/db/database.server";
import type { QueuedEditAsset } from "#/modules/viral-formats/model/edit-format-asset";
import type { EditFormat } from "#/modules/viral-formats/model/edit-status";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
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
import type { VideoProgress } from "#/modules/viral-formats/model/edit-session-stage";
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

type SessionVideoRow = Omit<SessionVideo, "thumbnailUrl" | "isReady" | "hasFailed"> & {
    thumbnailPath: string | null;
};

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
    const previousBatches = db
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
    // The progress reads the same batches through a subquery, so both run at once.
    const previous = previousBatches.as("previous_batch");
    const previousIds = db.select({ id: previous.id }).from(previous);
    const { rows, progress } = await runQueries({
        rows: attempt(() => previousBatches),
        progress: attempt(() => listVideoProgress(previousIds)),
    });

    return rows.map((row) => toSummary(row, progress.get(row.id) ?? []));
}

/** Each batch's raw videos with the status of their latest edit from it. */
async function listVideoProgress(
    sessionIds: Array<string> | SQLWrapper,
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
            isReady: row.videoStatus === "done",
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
    const { progress, batchEdits, looseEdits, covers } = await runQueries({
        progress: attempt(() => listVideoProgress(sessionIds)),
        batchEdits: attempt(() => listBatchEdits(userId, sessionIds)),
        looseEdits: attempt(() => listUserLooseEdits(userId)),
        covers: attempt(() => listBatchCovers(sessionIds)),
    });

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

/** The raw videos of these batches, oldest first in each, grouped by batch. */
async function listVideosOfSessions(
    sessionIds: ReadonlyArray<string>,
): Promise<Map<string, Array<SessionVideo>>> {
    const rows = await db
        .select({
            sessionId: editSessionVideos.sessionId,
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
        .where(inArray(editSessionVideos.sessionId, [...sessionIds]))
        .orderBy(asc(editSessionVideos.createdAt), asc(editSessionVideos.id))
        .limit(sessionIds.length * MAX_SESSION_VIDEOS);
    const videosBySession = new Map<string, Array<SessionVideo>>();

    for (const { sessionId, ...row } of rows) {
        const sessionVideos = videosBySession.get(sessionId) ?? [];
        sessionVideos.push(toSessionVideo(row));
        videosBySession.set(sessionId, sessionVideos);
    }

    return videosBySession;
}

function toSessionVideo(row: SessionVideoRow): SessionVideo {
    const { thumbnailPath, ...video } = row;

    return {
        ...video,
        thumbnailUrl: toThumbnailUrl(video.id, thumbnailPath),
        isReady: video.status === "done",
        hasFailed: video.status === "failed" || video.status === "cancelled",
    };
}

async function listSessionVideos(sessionId: string): Promise<Array<SessionVideo>> {
    const videosBySession = await listVideosOfSessions([sessionId]);

    return videosBySession.get(sessionId) ?? [];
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

    return await buildEditSessionView(userId, session);
}

/** The batch row was already read with its owner check; this reads what hangs from it. */
async function buildEditSessionView(userId: string, session: SessionRow): Promise<EditSessionView> {
    const sessionId = session.id;
    const { sessionVideos, notes, sessionEdits } = await runQueries({
        sessionVideos: attempt(() => listSessionVideos(sessionId)),
        notes: attempt(() => listSessionNotes(sessionId)),
        sessionEdits: attempt(() => listSessionEdits(userId, sessionId)),
    });

    const statuses = new Map(sessionEdits.map((edit) => [edit.videoId, edit.status]));
    const progress = sessionVideos.map((video) => ({
        hasFailed: video.hasFailed,
        isReady: video.isReady,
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

    const bounds = await findFormatBounds(userId, requested.format);

    if (bounds === null || (batchId !== undefined && bounds.first.id !== sessionId)) {
        return null;
    }

    // The workspace opens on its latest batch unless a specific batch was asked for.
    let selected = bounds.last;

    if (batchId !== undefined || bounds.first.id !== requested.id) {
        selected = requested;
    }

    const { session, previousBatches, formatNotes, assets } = await runQueries({
        session: attempt(() => buildEditSessionView(userId, selected)),
        previousBatches: attempt(() => listPreviousBatches(userId, selected)),
        formatNotes: attempt(() => listFormatNotes(userId, selected)),
        assets: attempt(() => listFormatAssets(userId, selected.format)),
    });

    return {
        ...session,
        workspaceId: bounds.first.id,
        batchTitle: session.title,
        title: toFormatName(session.format),
        previousBatches,
        formatNotes,
        assets,
    };
}

/** The person's first batch of the format (the workspace) and the latest one, in one query. */
async function findFormatBounds(
    userId: string,
    format: EditFormat,
): Promise<{ first: SessionRow; last: SessionRow } | null> {
    const sameFormat = and(eq(editSessions.userId, userId), eq(editSessions.format, format));
    const firstNumber = db
        .select({ value: min(editSessions.number) })
        .from(editSessions)
        .where(sameFormat);
    const lastNumber = db
        .select({ value: max(editSessions.number) })
        .from(editSessions)
        .where(sameFormat);
    const rows = await db
        .select(SESSION_COLUMNS)
        .from(editSessions)
        .where(
            and(
                sameFormat,
                or(
                    sql`${editSessions.number} = (${firstNumber})`,
                    sql`${editSessions.number} = (${lastNumber})`,
                ),
            ),
        )
        .orderBy(asc(editSessions.number));
    const first = rows.at(0);
    const last = rows.at(-1);

    if (first === undefined || last === undefined) {
        return null;
    }

    return { first, last };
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
export async function listQueuedEditSessions(
    userId: string,
    selection?: { format: EditFormat; number: number },
): Promise<Array<QueuedEditSession>> {
    const filters = [
        eq(editSessions.userId, userId),
        eq(editSessions.status, "queued"),
        hasVideoLeftToEdit(),
    ];

    if (selection !== undefined) {
        filters.push(
            eq(editSessions.format, selection.format),
            eq(editSessions.number, selection.number),
        );
    }

    const rows = await db
        .select(SESSION_COLUMNS)
        .from(editSessions)
        .where(and(...filters))
        .orderBy(asc(editSessions.createdAt))
        .limit(MAX_QUEUED_SESSIONS_FOR_CLAUDE);

    if (rows.length === 0) {
        return [];
    }

    // One query per kind for every batch at once, instead of a round of queries per batch.
    const sessionIds = rows.map((row) => row.id);
    const { videosBySession, editsBySession, adjustmentsBySession, assetsByFormat } =
        await runQueries({
            videosBySession: attempt(() => listVideosOfSessions(sessionIds)),
            editsBySession: attempt(() => listBatchEdits(userId, sessionIds)),
            adjustmentsBySession: attempt(() => listQueuedAdjustments(userId, sessionIds)),
            assetsByFormat: attempt(() => listQueuedAssetsByFormat(userId, rows)),
        });

    return rows.map((row) => ({
        sessionId: row.id,
        title: toEditSessionTitle(row.format, row.number),
        format: row.format,
        adjustments: adjustmentsBySession.get(row.id) ?? [],
        assets: assetsByFormat.get(row.format) ?? [],
        videos: toQueuedVideos(videosBySession.get(row.id) ?? [], editsBySession.get(row.id) ?? []),
    }));
}

/** A video counts as edited once its latest edit from the batch has not failed. */
function toQueuedVideos(
    sessionVideos: Array<SessionVideo>,
    sessionEdits: Array<EditView>,
): QueuedEditSession["videos"] {
    const editedVideoIds = new Set(
        sessionEdits.filter((edit) => edit.status !== "failed").map((edit) => edit.videoId),
    );

    return sessionVideos
        .filter((video) => video.hasFailed === false)
        .map((video) => ({
            videoId: video.id,
            title: video.title,
            durationSeconds: video.durationSeconds,
            isTranscribed: video.isReady,
            hasEdit: editedVideoIds.has(video.id),
        }));
}

/**
 * Each queued batch's adjustments: the latest notes of the person's batches of its format up to
 * it, oldest first, the same notes listFormatNotes reads for one batch.
 */
async function listQueuedAdjustments(
    userId: string,
    sessionIds: Array<string>,
): Promise<Map<string, Array<string>>> {
    const queued = alias(editSessions, "queued_session");
    const formatNote = db
        .select({
            id: editSessionNotes.id,
            body: editSessionNotes.body,
            createdAt: editSessionNotes.createdAt,
        })
        .from(editSessionNotes)
        .innerJoin(editSessions, eq(editSessions.id, editSessionNotes.sessionId))
        .where(
            and(
                eq(editSessions.userId, queued.userId),
                eq(editSessions.format, queued.format),
                lte(editSessions.number, queued.number),
            ),
        )
        .orderBy(desc(editSessionNotes.createdAt), desc(editSessionNotes.id))
        .limit(MAX_SESSION_NOTES)
        .as("format_note");
    const rows = await db
        .select({ sessionId: queued.id, body: formatNote.body })
        .from(queued)
        .innerJoinLateral(formatNote, sql`true`)
        .where(and(eq(queued.userId, userId), inArray(queued.id, sessionIds)))
        .orderBy(asc(formatNote.createdAt), asc(formatNote.id));

    return groupBodiesBySession(rows);
}

function groupBodiesBySession(
    rows: Array<{ sessionId: string; body: string }>,
): Map<string, Array<string>> {
    const bodiesBySession = new Map<string, Array<string>>();

    for (const row of rows) {
        const bodies = bodiesBySession.get(row.sessionId) ?? [];
        bodies.push(row.body);
        bodiesBySession.set(row.sessionId, bodies);
    }

    return bodiesBySession;
}

const ASSET_QUERY_CONCURRENCY = 3;

/** The ready assets of each format the queued batches use, read once per format. */
async function listQueuedAssetsByFormat(
    userId: string,
    rows: Array<SessionRow>,
): Promise<Map<EditFormat, Array<QueuedEditAsset>>> {
    const formats = [...new Set(rows.map((row) => row.format))];
    const entries = await runWithConcurrency(
        formats,
        ASSET_QUERY_CONCURRENCY,
        async (format) => [format, await listQueuedFormatAssets(userId, format)] as const,
    );

    return new Map(entries);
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
