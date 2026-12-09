import { availableParallelism } from "node:os";
import { createConcurrencyLimit } from "#/shared/server/create-concurrency-limit.server";
import { getEnvironment } from "#/shared/server/env.server";
import type { Environment } from "#/shared/server/env.server";

const TARGET_CPUS_PER_RENDER = 3;
const MAX_DECODER_THREADS = 2;
const MAX_ENCODER_THREADS = 3;

export interface RenderCapacityPlan {
    cpuBudget: number;
    concurrency: number;
    decoderThreads: string;
    encoderThreads: string;
}

interface ClipRenderCapacity extends RenderCapacityPlan {
    /** Every ffmpeg encode of the worker (clips and format edits) takes one slot. */
    slots: ReturnType<typeof createConcurrencyLimit>;
}

type CapacitySettings = Pick<
    Environment,
    "FFMPEG_CPU_BUDGET" | "CLIP_RENDER_CONCURRENCY" | "CLIP_RENDER_THREADS"
>;

/**
 * Bun reports the host's cores even in a container with a lower CPU quota, so the budget set for
 * the container (FFMPEG_CPU_BUDGET) caps what it sees.
 */
export function planRenderCapacity(
    availableCpus: number,
    settings: CapacitySettings,
): RenderCapacityPlan {
    if (Number.isSafeInteger(availableCpus) === false || availableCpus < 1) {
        throw new RangeError(`Available CPUs must be a positive integer, got ${availableCpus}`);
    }

    const cpuBudget = Math.min(availableCpus, settings.FFMPEG_CPU_BUDGET ?? availableCpus);
    const threadOverride = settings.CLIP_RENDER_THREADS;

    return {
        cpuBudget,
        concurrency:
            settings.CLIP_RENDER_CONCURRENCY ?? Math.ceil(cpuBudget / TARGET_CPUS_PER_RENDER),
        decoderThreads: String(threadOverride ?? Math.min(cpuBudget, MAX_DECODER_THREADS)),
        encoderThreads: String(threadOverride ?? Math.min(cpuBudget, MAX_ENCODER_THREADS)),
    };
}

function createClipRenderCapacity(): ClipRenderCapacity {
    const plan = planRenderCapacity(availableParallelism(), getEnvironment());

    return { ...plan, slots: createConcurrencyLimit(plan.concurrency) };
}

let capacity: ClipRenderCapacity | null = null;

export function getClipRenderCapacity(): ClipRenderCapacity {
    capacity ??= createClipRenderCapacity();
    return capacity;
}
