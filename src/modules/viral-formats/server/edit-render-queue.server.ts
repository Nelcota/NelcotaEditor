import type { Db as JobDatabase, SendOptions, WorkOptions } from "pg-boss";
import { z } from "zod";
import { getJobQueue } from "#/shared/server/job-queue.server";

export const RENDER_EDIT_QUEUE = "render-edit";

/**
 * Two renders per worker: they share the render slots, so one downloads or stores while the other
 * encodes. One per person at a time, tracked in the database across replicas, so a batch of ten
 * edits from one person never makes another wait behind all of them.
 */
export const RENDER_EDIT_WORK_OPTIONS = {
    localConcurrency: 2,
    groupConcurrency: 1,
} as const satisfies WorkOptions;

const TWO_HOURS_IN_SECONDS = 2 * 60 * 60;
const JOB_HEARTBEAT_SECONDS = 60;

export const renderEditJobSchema = z.object({
    editId: z.uuid(),
    attempt: z.int().positive().default(1),
});

export type RenderEditJob = z.infer<typeof renderEditJobSchema>;

let queueReadyPromise: Promise<void> | null = null;

// A render is expensive and its failure is recorded on the edit, so pg-boss does not retry it.
async function createRenderEditQueue(): Promise<void> {
    const jobQueue = await getJobQueue();
    await jobQueue.createQueue(RENDER_EDIT_QUEUE, {
        policy: "stately",
        expireInSeconds: TWO_HOURS_IN_SECONDS,
        retryLimit: 0,
    });
}

/** A failed attempt is forgotten, so a database hiccup does not break every later enqueue. */
async function createRenderEditQueueOrReset(): Promise<void> {
    try {
        await createRenderEditQueue();
    } catch (error) {
        queueReadyPromise = null;
        throw error;
    }
}

export function ensureRenderEditQueue(): Promise<void> {
    if (queueReadyPromise === null) {
        queueReadyPromise = createRenderEditQueueOrReset();
    }

    return queueReadyPromise;
}

export interface EditRenderRequest {
    editId: string;
    /** The edit's owner: the worker renders one edit per person at a time. */
    userId: string;
    attempt?: number;
}

/** What the job is sent with; the group keeps one person's batch from holding every render. */
export function buildEditRenderSendOptions(
    request: EditRenderRequest,
    jobDatabase: JobDatabase,
): SendOptions {
    const { editId, userId } = request;
    const attempt = request.attempt ?? 1;

    if (userId.trim().length === 0) {
        throw new RangeError(`Cannot enqueue the render of edit ${editId} without its owner`);
    }

    return {
        db: jobDatabase,
        singletonKey: `${editId}:${attempt}`,
        heartbeatSeconds: JOB_HEARTBEAT_SECONDS,
        group: { id: userId },
    };
}

/** Sent inside the transaction that inserts the edit, so neither exists without the other. */
export async function enqueueEditRender(
    request: EditRenderRequest,
    jobDatabase: JobDatabase,
): Promise<void> {
    const { editId } = request;
    const attempt = request.attempt ?? 1;
    await ensureRenderEditQueue();
    const jobQueue = await getJobQueue();
    const jobId = await jobQueue.send(
        RENDER_EDIT_QUEUE,
        { editId, attempt } satisfies RenderEditJob,
        buildEditRenderSendOptions(request, jobDatabase),
    );

    if (jobId === null) {
        throw new Error(`Enqueuing the render of edit ${editId} returned no job`);
    }
}
