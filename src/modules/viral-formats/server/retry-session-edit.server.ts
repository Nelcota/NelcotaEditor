import { and, desc, eq, sql } from "drizzle-orm";
import { fromDrizzle } from "pg-boss";
import { db } from "#/db/database.server";
import { enqueueEditRender } from "#/modules/viral-formats/server/edit-render-queue.server";
import { edits, editSessions } from "#/modules/viral-formats/viral-formats.schema";
import type { Edit } from "#/modules/viral-formats/viral-formats.schema";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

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

/** Serializes retries with new plans from Claude and keeps the original edit and plan. */
export async function retrySessionEdit(userId: string, editId: string): Promise<boolean> {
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
                renderQueuedAt: sql`now()`,
                renderStartedAt: null,
                renderAttempt: sql`${edits.renderAttempt} + 1`,
            })
            .where(and(eq(edits.id, editId), eq(edits.userId, userId), eq(edits.status, "failed")))
            .returning({ attempt: edits.renderAttempt });

        if (updated === undefined) {
            return false;
        }

        await enqueueEditRender(editId, fromDrizzle(transaction, sql), updated.attempt);
        return true;
    });
}
