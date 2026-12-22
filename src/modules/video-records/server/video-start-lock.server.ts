import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import { sql } from "drizzle-orm";
import type { db } from "#/db/database.server";

const VIDEO_START_LOCK_PREFIX = "video-start:";

type LockDatabase = Pick<typeof db, "execute">;

/** The advisory lock key every start of processing for one person takes in its transaction. */
export function buildVideoStartLockKey(userId: string): string {
    if (userId.trim().length === 0) {
        throw new RangeError("A video start lock needs an account id");
    }

    return `${VIDEO_START_LOCK_PREFIX}${userId}`;
}

/**
 * Holds the person's video start lock at session level while `work` runs, so no video of theirs
 * starts processing meanwhile. `database` must be bound to one connection for the whole call.
 */
export async function withVideoStartsHeld<Result>(
    database: LockDatabase,
    userId: string,
    work: () => Promise<Result>,
): Promise<Result> {
    const lockKey = buildVideoStartLockKey(userId);
    return Effect.runPromise(
        Effect.acquireUseRelease(
            attempt(() => database.execute(sql`select pg_advisory_lock(hashtext(${lockKey}))`)),
            () => attempt(work),
            () =>
                attempt(async () => {
                    await database.execute(sql`select pg_advisory_unlock(hashtext(${lockKey}))`);
                }),
        ),
    );
}
