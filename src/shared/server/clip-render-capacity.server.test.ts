import { describe, expect, it } from "vitest";
import { planRenderCapacity } from "#/shared/server/clip-render-capacity.server";

const NO_OVERRIDES = {
    FFMPEG_CPU_BUDGET: undefined,
    CLIP_RENDER_CONCURRENCY: undefined,
    CLIP_RENDER_THREADS: undefined,
};

describe("planRenderCapacity", () => {
    it("sizes the pool from the container budget, not the host's cores", () => {
        const plan = planRenderCapacity(6, { ...NO_OVERRIDES, FFMPEG_CPU_BUDGET: 3 });

        expect(plan).toEqual({
            cpuBudget: 3,
            concurrency: 1,
            decoderThreads: "2",
            encoderThreads: "3",
        });
    });

    it("uses the visible cores when no budget is set", () => {
        const plan = planRenderCapacity(8, NO_OVERRIDES);

        expect(plan.cpuBudget).toBe(8);
        expect(plan.concurrency).toBe(3);
    });

    it("never budgets more than the visible cores", () => {
        const plan = planRenderCapacity(2, { ...NO_OVERRIDES, FFMPEG_CPU_BUDGET: 6 });

        expect(plan.cpuBudget).toBe(2);
        expect(plan.encoderThreads).toBe("2");
    });

    it("keeps the explicit concurrency and thread overrides", () => {
        const plan = planRenderCapacity(6, {
            FFMPEG_CPU_BUDGET: 3,
            CLIP_RENDER_CONCURRENCY: 2,
            CLIP_RENDER_THREADS: 1,
        });

        expect(plan.concurrency).toBe(2);
        expect(plan.decoderThreads).toBe("1");
        expect(plan.encoderThreads).toBe("1");
    });

    it("rejects a CPU count that is not a positive integer", () => {
        expect(() => planRenderCapacity(0, NO_OVERRIDES)).toThrow(RangeError);
    });
});
