import { and, eq, inArray, sql } from "drizzle-orm";
import { fromDrizzle } from "pg-boss";
import { db } from "#/db/database.server";
import {
    RENDER_EDIT_QUEUE,
    enqueueEditRender,
    ensureRenderEditQueue,
} from "#/modules/viral-formats/server/edit-render-queue.server";
import { edits } from "#/modules/viral-formats/viral-formats.schema";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { logger } from "#/shared/server/logger.server";

const RECOVERY_QUEUE = "recover-interrupted-edits";
const EVERY_FIVE_MINUTES = "*/5 * * * *";
const RECOVERY_BATCH_SIZE = 100;
const MAX_RENDER_ATTEMPTS = 2;
const INTERRUPTED_MESSAGE = "A edição foi interrompida. Peça ao Claude para tentar de novo.";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type InterruptedEdit = Pick<typeof edits.$inferSelect, "id" | "renderAttempt">;

function findInterruptedEdits(transaction: Transaction): Promise<Array<InterruptedEdit>> {
    return transaction
        .select({ id: edits.id, renderAttempt: edits.renderAttempt })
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

async function recoverEdit(transaction: Transaction, edit: InterruptedEdit): Promise<void> {
    if (edit.renderAttempt >= MAX_RENDER_ATTEMPTS) {
        await transaction
            .update(edits)
            .set({
                status: "failed",
                errorMessage: INTERRUPTED_MESSAGE,
            })
            .where(eq(edits.id, edit.id));
        return;
    }

    const nextAttempt = edit.renderAttempt + 1;
    await transaction
        .update(edits)
        .set({
            status: "queued",
            errorMessage: null,
            renderAttempt: nextAttempt,
        })
        .where(eq(edits.id, edit.id));
    await enqueueEditRender(edit.id, fromDrizzle(transaction, sql), nextAttempt);
}

/** A job lost to a crash gets one new attempt; repeated interruptions become a visible failure. */
export async function recoverInterruptedEdits(): Promise<void> {
    await ensureRenderEditQueue();
    const recoveredCount = await db.transaction(async (transaction) => {
        const interrupted = await findInterruptedEdits(transaction);

        for (const edit of interrupted) {
            await recoverEdit(transaction, edit);
        }

        return interrupted.length;
    });

    if (recoveredCount > 0) {
        logger.warn({ editCount: recoveredCount }, "Recovered interrupted edit renders");
    }
}

export async function startInterruptedEditRecovery(): Promise<void> {
    const queue = await getJobQueue();
    await queue.createQueue(RECOVERY_QUEUE, { policy: "singleton", retryLimit: 0 });
    await queue.schedule(RECOVERY_QUEUE, EVERY_FIVE_MINUTES);
    await queue.work(RECOVERY_QUEUE, async () => {
        try {
            await recoverInterruptedEdits();
        } catch (error) {
            logger.error({ error }, "Could not recover interrupted edits");
            throw error;
        }
    });
    await queue.send(RECOVERY_QUEUE);
}
