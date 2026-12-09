import { and, desc, eq, sql } from "drizzle-orm";
import { fromDrizzle } from "pg-boss";
import { db } from "#/db/database.server";
import type { EditFormat } from "#/modules/viral-formats/model/edit-status";
import { isFormatAvailable } from "#/modules/viral-formats/server/assert-format-available.server";
import { assertStorageRoomLeft } from "#/modules/viral-formats/server/assert-storage-room-left.server";
import { enqueueEditRender } from "#/modules/viral-formats/server/edit-render-queue.server";
import { edits, editSessions } from "#/modules/viral-formats/viral-formats.schema";
import type { Edit } from "#/modules/viral-formats/viral-formats.schema";
import { UserFacingError } from "#/shared/server/user-facing-error";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const SUBSCRIBER_FORMAT_MESSAGE =
    "Este formato é para assinantes do Editor Oculto. Assine em Formatos Virais para montar o vídeo de novo.";

async function findLatestBatchEdit(
    transaction: Transaction,
    editId: string,
    userId: string,
): Promise<Pick<Edit, "id" | "status"> | null> {
    const [batch] = await transaction
        .select({ sessionId: editSessions.id, videoId: edits.videoId })
        .from(edits)
        .innerJoin(editSessions, eq(editSessions.id, edits.sessionId))
        .where(and(eq(edits.id, editId), eq(edits.userId, userId), eq(editSessions.userId, userId)))
        .for("update", { of: editSessions });

    if (batch === undefined) {
        return null;
    }

    const [latest] = await transaction
        .select({ id: edits.id, status: edits.status })
        .from(edits)
        .where(
            and(
                eq(edits.sessionId, batch.sessionId),
                eq(edits.videoId, batch.videoId),
                eq(edits.userId, userId),
            ),
        )
        .orderBy(desc(edits.createdAt), desc(edits.id))
        .limit(1);
    return latest ?? null;
}

async function findEditFormat(userId: string, editId: string): Promise<EditFormat | null> {
    const [edit] = await db
        .select({ format: edits.format })
        .from(edits)
        .where(and(eq(edits.id, editId), eq(edits.userId, userId)));
    return edit?.format ?? null;
}

/** The same rules a new edit passes, so a retry never renders what a new plan could not. */
async function assertCanRenderAgain(userId: string, format: EditFormat): Promise<void> {
    if ((await isFormatAvailable(userId, format)) === false) {
        throw new UserFacingError(SUBSCRIBER_FORMAT_MESSAGE);
    }

    await assertStorageRoomLeft(userId);
}

/** Serializes retries with new plans from Claude and keeps the original edit and plan. */
export async function retrySessionEdit(userId: string, editId: string): Promise<boolean> {
    const format = await findEditFormat(userId, editId);

    if (format === null) {
        return false;
    }

    await assertCanRenderAgain(userId, format);

    return await db.transaction(async (transaction) => {
        const latest = await findLatestBatchEdit(transaction, editId, userId);

        if (latest?.id !== editId) {
            return false;
        }

        if (latest.status !== "failed") {
            return true;
        }

        const [updated] = await transaction
            .update(edits)
            .set({
                status: "queued",
                errorMessage: null,
                renderStartedAt: null,
                renderAttempt: sql`${edits.renderAttempt} + 1`,
                automaticResumeCount: 0,
            })
            .where(and(eq(edits.id, editId), eq(edits.userId, userId), eq(edits.status, "failed")))
            .returning({ attempt: edits.renderAttempt });

        if (updated === undefined) {
            return false;
        }

        await enqueueEditRender(
            { editId, userId, attempt: updated.attempt },
            fromDrizzle(transaction, sql),
        );
        return true;
    });
}
