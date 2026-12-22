import { rm } from "node:fs/promises";
import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";

// Register cleanup before the first write, since even a failed write can leave a partial file.
export function withTemporaryFile<Result>(
    filePath: string,
    work: () => Promise<Result>,
): Promise<Result> {
    if (filePath.trim().length === 0) {
        throw new RangeError("A temporary file needs a path");
    }

    const remove = attempt(() => rm(filePath, { force: true }));
    return Effect.runPromise(Effect.onExit(attempt(work), () => remove));
}
