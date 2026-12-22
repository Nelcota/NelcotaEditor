import { MixedScheduler } from "effect/Scheduler";
import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import * as Semaphore from "effect/Semaphore";
import * as Cause from "effect/Cause";
import * as Exit from "effect/Exit";

// Hand the permit to queued work before the caller can submit another task.
const scheduler = new MixedScheduler("sync", (resume) => {
    let isCancelled = false;
    queueMicrotask(() => {
        if (isCancelled === false) {
            resume();
        }
    });
    return () => {
        isCancelled = true;
    };
});

interface ConcurrencyLimit {
    run<Result>(signal: AbortSignal, task: () => Promise<Result>): Promise<Result>;
}

export function createConcurrencyLimit(limit: number): ConcurrencyLimit {
    if (Number.isSafeInteger(limit) === false || limit < 1) {
        throw new RangeError(`Concurrency limit must be a positive integer, got ${limit}`);
    }

    const slots = Semaphore.makeUnsafe(limit);

    async function run<Result>(signal: AbortSignal, task: () => Promise<Result>): Promise<Result> {
        signal.throwIfAborted();
        // Waiting is interruptible. An active process owns its slot until it actually exits.
        const work = attempt(() => {
            signal.throwIfAborted();
            return task();
        });
        const exit = await Effect.runPromiseExit(slots.withPermit(Effect.uninterruptible(work)), {
            signal,
            scheduler,
        });

        if (Exit.isSuccess(exit)) {
            return exit.value;
        }

        const cause = exit.cause;
        if (Cause.hasInterruptsOnly(cause)) {
            signal.throwIfAborted();
        }

        throw Cause.squash(cause);
    }

    return { run };
}
