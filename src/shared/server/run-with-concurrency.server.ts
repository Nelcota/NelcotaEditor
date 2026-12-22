import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";

/** Keep input order and let running file operations settle before their workspace is removed. */
export async function runWithConcurrency<Item, Result>(
    items: ReadonlyArray<Item>,
    limit: number,
    task: (item: Item, index: number) => Promise<Result>,
): Promise<Array<Result>> {
    if (Number.isSafeInteger(limit) === false || limit < 1) {
        throw new RangeError(`Concurrency limit must be a positive integer, got ${limit}`);
    }

    return Effect.runPromise(
        Effect.forEach(
            items,
            (item, index) => Effect.uninterruptible(attempt(() => task(item, index))),
            { concurrency: limit },
        ),
    );
}
