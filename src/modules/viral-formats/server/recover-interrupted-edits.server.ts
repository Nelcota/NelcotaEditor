import { and, eq, inArray, sql } from "drizzle-orm";
import { fromDrizzle } from "pg-boss";
import { db } from "#/db/database.server";
import {
    RENDER_EDIT_QUEUE,
    enqueueEditRender,
} from "#/modules/viral-formats/server/edit-render-queue.server";
import { edits } from "#/modules/viral-formats/viral-formats.schema";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { logger } from "#/shared/server/logger.server";

const RECOVERY_QUEUE = "recover-interrupted-edits";
const EVERY_FIVE_MINUTES = "*/5 * * * *";
const RECOVERY_BATCH_SIZE = 100;
/**
 * A deploy or a worker crash stops a render midway; it starts again on its own up to this many
 * times after each start by the owner. A render that kills its worker every time stops there.
 * Counted apart from renderAttempt, which the owner's retries also move on.
 */
const MAX_AUTOMATIC_RESUMES = 2;
const INTERRUPTED_MESSAGE = "A edição foi interrompida. Tente novamente.";
const STANDALONE_INTERRUPTED_MESSAGE =
    "A edição foi interrompida. Peça ao seu editor para tentar de novo.";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

interface InterruptedEdit {
    id: string;
    userId: string;
    renderAttempt: number;
    automaticResumeCount: number;
}

/** Edits waiting or rendering with no live job: their worker stopped or the job was lost. */
async function lockInterruptedEdits(transaction: Transaction): Promise<Array<InterruptedEdit>> {
    return await transaction
        .select({
            id: edits.id,
            userId: edits.userId,
            renderAttempt: edits.renderAttempt,
            automaticResumeCount: edits.automaticResumeCount,
        })
        .from(edits)
        .where(
            and(
                inArray(edits.status, ["queued", "rendering"]),
                sql`not exists (
                select 1 from pgboss.job
                where job.name = ${RENDER_EDIT_QUEUE}
                and job.singleton_key in (
                    ${edits.id}::text || ':' || ${edits.renderAttempt}::text,
                    case when ${edits.renderAttempt} = 1 then ${edits.id}::text end
                )
                and job.state in ('created', 'retry', 'active')
            )`,
            ),
        )
        .orderBy(edits.updatedAt, edits.id)
        .limit(RECOVERY_BATCH_SIZE)
        .for("update", { skipLocked: true });
}

/** The first queue time stays, so the time to the first ready edit counts the lost attempt. */
async function resumeEdit(transaction: Transaction, edit: InterruptedEdit): Promise<void> {
    const nextAttempt = edit.renderAttempt + 1;
    await transaction
        .update(edits)
        .set({
            status: "queued",
            errorMessage: null,
            renderStartedAt: null,
            renderAttempt: nextAttempt,
            automaticResumeCount: edit.automaticResumeCount + 1,
        })
        .where(and(eq(edits.id, edit.id), eq(edits.renderAttempt, edit.renderAttempt)));
    await enqueueEditRender(
        { editId: edit.id, userId: edit.userId, attempt: nextAttempt },
        fromDrizzle(transaction, sql),
    );
}

async function failEdits(transaction: Transaction, editIds: Array<string>): Promise<void> {
    if (editIds.length === 0) {
        return;
    }

    await transaction
        .update(edits)
        .set({
            status: "failed",
            errorMessage: sql`case when ${edits.sessionId} is null then ${STANDALONE_INTERRUPTED_MESSAGE} else ${INTERRUPTED_MESSAGE} end`,
        })
        .where(inArray(edits.id, editIds));
}

/** Starts an interrupted render again, or releases it as failed so the owner can retry it. */
export async function recoverInterruptedEdits(): Promise<void> {
    const outcome = await db.transaction(async (transaction) => {
        const interrupted = await lockInterruptedEdits(transaction);
        const resumable = interrupted.filter(
            (edit) => edit.automaticResumeCount < MAX_AUTOMATIC_RESUMES,
        );
        const exhaustedIds = interrupted
            .filter((edit) => edit.automaticResumeCount >= MAX_AUTOMATIC_RESUMES)
            .map((edit) => edit.id);

        // One after the other on the same transaction; the batch is capped above.
        for (const edit of resumable) {
            await resumeEdit(transaction, edit);
        }

        await failEdits(transaction, exhaustedIds);
        return { resumedCount: resumable.length, failedCount: exhaustedIds.length };
    });

    if (outcome.resumedCount > 0 || outcome.failedCount > 0) {
        logger.warn(outcome, "Recovered interrupted edits");
    }
}

export async function startInterruptedEditRecovery(): Promise<void> {
    const queue = await getJobQueue();
    await queue.createQueue(RECOVERY_QUEUE, { policy: "singleton", retryLimit: 0 });
    await queue.schedule(RECOVERY_QUEUE, EVERY_FIVE_MINUTES);
    // Logged here and not rethrown: the next run comes in five minutes and retries nothing, so a
    // failed job record would only repeat the log.
    await queue.work(RECOVERY_QUEUE, async () => {
        try {
            await recoverInterruptedEdits();
        } catch (error) {
            logger.error({ error }, "Could not recover interrupted edits");
        }
    });
    await queue.send(RECOVERY_QUEUE);
}
