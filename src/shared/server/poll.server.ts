import * as Effect from "effect/Effect";

// Stop immediately during sleep, but drain an in-flight save or database check before exit.
export function poll(intervalMs: number, tick: Effect.Effect<void>): Effect.Effect<never> {
    if (Number.isSafeInteger(intervalMs) === false || intervalMs < 1) {
        throw new RangeError("Polling needs a positive interval in milliseconds");
    }

    return Effect.forever(Effect.andThen(Effect.sleep(intervalMs), Effect.uninterruptible(tick)));
}
