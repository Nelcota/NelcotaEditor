import { and, inArray, sql } from "drizzle-orm";
import { db } from "#/db/database.server";
import { RENDER_EDIT_QUEUE } from "#/modules/viral-formats/server/edit-render-queue.server";
import { edits } from "#/modules/viral-formats/viral-formats.schema";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { logger } from "#/shared/server/logger.server";

const RECOVERY_QUEUE = "recover-interrupted-edits";
const EVERY_FIVE_MINUTES = "*/5 * * * *";
const RECOVERY_BATCH_SIZE = 100;
const INTERRUPTED_MESSAGE = "A edição foi interrompida. Tente novamente.";
const STANDALONE_INTERRUPTED_MESSAGE =
    "A edição foi interrompida. Peça ao Claude para tentar de novo.";

/** A failed or missing job must release its edit so the owner can retry the same plan. */
export async function recoverInterruptedEdits(): Promise<void> {
    const interrupted = db
        .select({ id: edits.id })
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

    const recovered = await db
        .update(edits)
        .set({
            status: "failed",
            errorMessage: sql`case when ${edits.sessionId} is null then ${STANDALONE_INTERRUPTED_MESSAGE} else ${INTERRUPTED_MESSAGE} end`,
        })
        .where(inArray(edits.id, interrupted))
        .returning({ id: edits.id });

    if (recovered.length > 0) {
        logger.warn({ editCount: recovered.length }, "Marked interrupted edits as failed");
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
