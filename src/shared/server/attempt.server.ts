import * as Effect from "effect/Effect";

// Existing adapters reject with domain errors that callers recognize by identity.
export function attempt<Value>(operation: () => PromiseLike<Value>): Effect.Effect<Value, unknown> {
    return Effect.tryPromise({ try: operation, catch: (cause) => cause });
}
