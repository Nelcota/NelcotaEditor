import * as Effect from "effect/Effect";

// Only fixed sets of independent reads belong here. Lists use runWithConcurrency.
export function runQueries<Results extends Record<string, unknown>>(queries: {
    [Name in keyof Results]: Effect.Effect<Results[Name], unknown>;
}): Promise<Results>;
export function runQueries(
    queries: Record<string, Effect.Effect<unknown, unknown>>,
): Promise<Record<string, unknown>> {
    return Effect.runPromise(Effect.all(queries, { concurrency: "unbounded" }));
}
