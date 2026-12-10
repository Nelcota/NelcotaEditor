import { and, count, desc, eq, notInArray, sql } from "drizzle-orm";
import { db } from "#/db/database.server";
import { recordEditorMilestone } from "#/modules/auth/server/record-editor-milestone.server";
import { videos } from "#/modules/video-records/video-records.schema";
import {
    MAX_SESSION_NOTES,
    MAX_SESSION_VIDEOS,
    EMPTY_SESSION_MESSAGE,
    UNUSABLE_VIDEO_STATUSES,
} from "#/modules/viral-formats/model/edit-session";
import type { EditFormat } from "#/modules/viral-formats/model/edit-status";
import {
    editFormatAssets,
    editSessionNotes,
    editSessionVideos,
    editSessions,
} from "#/modules/viral-formats/viral-formats.schema";
import { logger } from "#/shared/server/logger.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export class EditSessionNotFoundError extends UserFacingError {
    constructor() {
        super("Esta edição não existe mais.");
        this.name = "EditSessionNotFoundError";
    }
}

export class EditSessionLockedError extends UserFacingError {
    constructor() {
        super(
            "Esta edição já foi para o seu editor. Adicione um novo lote para mandar mais vídeos.",
        );
        this.name = "EditSessionLockedError";
    }
}

export class EditSessionFullError extends UserFacingError {
    constructor() {
        super(
            `Cada edição leva até ${MAX_SESSION_VIDEOS} vídeos. Adicione os próximos vídeos em um novo lote.`,
        );
        this.name = "EditSessionFullError";
    }
}

export class EditSessionVideoUnusableError extends UserFacingError {
    constructor() {
        super("Este vídeo não pode entrar nesta edição. Envie o arquivo de novo.");
        this.name = "EditSessionVideoUnusableError";
    }
}

export class EditSessionNotesFullError extends UserFacingError {
    constructor() {
        super(`Esta edição já tem ${MAX_SESSION_NOTES} ajustes. Junte os pedidos em uma mensagem.`);
        this.name = "EditSessionNotesFullError";
    }
}

export class EditSessionEmptyError extends UserFacingError {
    constructor() {
        super(EMPTY_SESSION_MESSAGE);
        this.name = "EditSessionEmptyError";
    }
}

class EditSessionAssetsPendingError extends UserFacingError {
    constructor() {
        super("Aguarde o processamento dos arquivos de contexto.");
        this.name = "EditSessionAssetsPendingError";
    }
}

interface SessionVideoInput {
    sessionId: string;
    videoId: string;
}

/**
 * Runs a change on the person's batch while it is still open, holding its row so two requests
 * (parallel uploads, a double click) cannot both pass a limit. Another person's batch reads as
 * missing.
 */
async function withOpenSession<T>(
    userId: string,
    sessionId: string,
    change: (transaction: Transaction, format: EditFormat) => Promise<T>,
): Promise<T> {
    return await db.transaction(async (transaction) => {
        const [session] = await transaction
            .select({ status: editSessions.status, format: editSessions.format })
            .from(editSessions)
            .where(and(eq(editSessions.id, sessionId), eq(editSessions.userId, userId)))
            .for("update");

        if (session === undefined) {
            throw new EditSessionNotFoundError();
        }

        if (session.status !== "collecting") {
            throw new EditSessionLockedError();
        }

        return await change(transaction, session.format);
    });
}

async function countSessionVideos(transaction: Transaction, sessionId: string): Promise<number> {
    const [row] = await transaction
        .select({ total: count() })
        .from(editSessionVideos)
        .where(eq(editSessionVideos.sessionId, sessionId));

    return row?.total ?? 0;
}

/** Videos that failed or were cancelled can never be edited, so they do not fill a request. */
async function countUsableSessionVideos(
    transaction: Transaction,
    sessionId: string,
): Promise<number> {
    const [row] = await transaction
        .select({ total: count() })
        .from(editSessionVideos)
        .innerJoin(videos, eq(videos.id, editSessionVideos.videoId))
        .where(
            and(
                eq(editSessionVideos.sessionId, sessionId),
                notInArray(videos.status, [...UNUSABLE_VIDEO_STATUSES]),
            ),
        );

    return row?.total ?? 0;
}

/**
 * Opens the person's next batch in a format and returns its id. A draft in the format is reused. A per-person lock serializes simultaneous requests.
 */
export async function createEditSession(userId: string, format: EditFormat): Promise<string> {
    if (userId.trim().length === 0) {
        throw new RangeError("An edit session needs the signed-in person's id");
    }

    const sessionId = await db.transaction(async (transaction) => {
        await transaction.execute(
            sql`select pg_advisory_xact_lock(hashtext(${`edit-sessions:${userId}`}))`,
        );
        const [latest] = await transaction
            .select({
                id: editSessions.id,
                status: editSessions.status,
                number: editSessions.number,
            })
            .from(editSessions)
            .where(and(eq(editSessions.userId, userId), eq(editSessions.format, format)))
            .orderBy(desc(editSessions.number))
            .limit(1);

        if (latest?.status === "collecting") {
            return latest.id;
        }

        const [created] = await transaction
            .insert(editSessions)
            .values({ userId, format, number: (latest?.number ?? 0) + 1 })
            .returning({ id: editSessions.id });

        if (created === undefined) {
            throw new Error("Insert of an edit session returned no row");
        }

        return created.id;
    });
    logger.info({ userId, sessionId, format }, "edit session opened");
    return sessionId;
}

/** Puts one of the person's raw format videos into their open batch. */
export async function addSessionVideo(userId: string, input: SessionVideoInput): Promise<void> {
    const { sessionId, videoId } = input;
    await withOpenSession(userId, sessionId, async (transaction) => {
        const [video] = await transaction
            .select({ purpose: videos.purpose })
            .from(videos)
            .where(and(eq(videos.id, videoId), eq(videos.userId, userId)));

        // Another person's video and a clips video answer the same.
        if (video === undefined || video.purpose !== "format") {
            throw new EditSessionVideoUnusableError();
        }

        if ((await countSessionVideos(transaction, sessionId)) >= MAX_SESSION_VIDEOS) {
            throw new EditSessionFullError();
        }

        // A video already in this batch (a retried request) stays as it is.
        const inserted = await transaction
            .insert(editSessionVideos)
            .values({ sessionId, videoId })
            .onConflictDoNothing()
            .returning({ id: editSessionVideos.id });

        if (inserted.length > 0) {
            await recordEditorMilestone({ userId, milestone: "first_upload" }, transaction);
        }
    });
}

async function insertSessionNote(
    transaction: Transaction,
    input: { sessionId: string; body: string },
): Promise<void> {
    const { sessionId, body } = input;
    const [noteCount] = await transaction
        .select({ total: count() })
        .from(editSessionNotes)
        .where(eq(editSessionNotes.sessionId, sessionId));

    if ((noteCount?.total ?? 0) >= MAX_SESSION_NOTES) {
        throw new EditSessionNotesFullError();
    }

    await transaction.insert(editSessionNotes).values({ sessionId, body });
}

/** Saves one adjustment the person wants in every video of the batch. */
export async function addSessionNote(
    userId: string,
    input: { sessionId: string; body: string },
): Promise<void> {
    await withOpenSession(userId, input.sessionId, (transaction) =>
        insertSessionNote(transaction, input),
    );
}

export async function saveFormatPreference(
    userId: string,
    input: { sessionId: string; body: string },
): Promise<boolean> {
    return await db.transaction(async (transaction) => {
        const [session] = await transaction
            .select({ id: editSessions.id })
            .from(editSessions)
            .where(and(eq(editSessions.id, input.sessionId), eq(editSessions.userId, userId)))
            .for("update");

        if (session === undefined) {
            return false;
        }

        const [existing] = await transaction
            .select({ id: editSessionNotes.id })
            .from(editSessionNotes)
            .where(
                and(
                    eq(editSessionNotes.sessionId, session.id),
                    eq(editSessionNotes.body, input.body),
                ),
            )
            .limit(1);

        if (existing === undefined) {
            await insertSessionNote(transaction, input);
        }

        return true;
    });
}

async function assertContextIsReady(
    transaction: Transaction,
    userId: string,
    format: EditFormat,
): Promise<void> {
    const pending = await transaction
        .select({ id: editFormatAssets.id })
        .from(editFormatAssets)
        .where(
            and(
                eq(editFormatAssets.userId, userId),
                eq(editFormatAssets.format, format),
                eq(editFormatAssets.status, "pending"),
            ),
        )
        .limit(1);

    if (pending.length > 0) {
        throw new EditSessionAssetsPendingError();
    }
}

/** Closes the batch for changes and puts it in the queue the person's Claude reads. */
export async function queueEditSession(
    userId: string,
    sessionId: string,
    adjustment = "",
): Promise<void> {
    await withOpenSession(userId, sessionId, async (transaction, format) => {
        if ((await countUsableSessionVideos(transaction, sessionId)) === 0) {
            throw new EditSessionEmptyError();
        }

        await assertContextIsReady(transaction, userId, format);

        if (adjustment.length > 0) {
            await insertSessionNote(transaction, { sessionId, body: adjustment });
        }

        await transaction
            .update(editSessions)
            .set({ status: "queued", requestPreparedAt: sql`now()` })
            .where(eq(editSessions.id, sessionId));
    });
    logger.info({ userId, sessionId }, "edit session queued for claude");
}
