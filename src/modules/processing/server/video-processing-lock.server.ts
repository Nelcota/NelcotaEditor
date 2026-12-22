import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import * as Exit from "effect/Exit";
import type { PoolClient } from "pg";
import { z } from "zod";
import { db } from "#/db/database.server";
import { VideoProcessingLockLostError } from "#/modules/processing/model/video-processing-lock-lost-error";

const VIDEO_PROCESSING_LOCK_PREFIX = "video-process:";

const lockRowSchema = z.object({ isLocked: z.boolean() });

/** Runs the work holding the lock, then fails the run if the lock's connection died meanwhile. */
function runLocked(
    connection: PoolClient,
    lockKey: string,
    work: () => Promise<void>,
): Effect.Effect<boolean, unknown> {
    const acquire = attempt(async () => {
        const result = await connection.query(
            'select pg_try_advisory_lock(hashtext($1)) as "isLocked"',
            [lockKey],
        );
        const parsed = lockRowSchema.safeParse(result.rows[0]);
        if (parsed.success === false) {
            throw parsed.error;
        }

        return parsed.data.isLocked;
    });

    return Effect.acquireUseRelease(
        acquire,
        (isLocked) => {
            if (isLocked === false) {
                return Effect.succeed(false);
            }

            return Effect.as(attempt(work), true);
        },
        (isLocked) => {
            if (isLocked === false) {
                return Effect.void;
            }

            return Effect.asVoid(
                attempt(() =>
                    connection.query("select pg_advisory_unlock(hashtext($1))", [lockKey]),
                ),
            );
        },
    );
}

/**
 * Runs the work only when no other worker is processing the same video, and returns whether it
 * ran. The session lock lives on a dedicated connection held for the whole run: if the worker
 * dies, Postgres drops the connection and the lock with it, so a video is never locked forever.
 * The pool is sized for one such connection per concurrent video (see database.server.ts).
 */
export async function runWithVideoProcessingLock(
    videoId: string,
    work: () => Promise<void>,
): Promise<boolean> {
    if (videoId.trim().length === 0) {
        throw new RangeError("Cannot lock processing of a video without an id");
    }

    const lockKey = `${VIDEO_PROCESSING_LOCK_PREFIX}${videoId}`;
    const connectionErrors: Array<Error> = [];
    // A checked-out client has no pool listener: without this one, the connection dying mid-run
    // (a database restart) would be an unhandled error that exits the worker.
    const recordConnectionError = (error: Error): void => {
        connectionErrors.push(error);
    };
    const locked = Effect.acquireUseRelease(
        attempt(() => db.$client.connect()),
        (connection) => {
            connection.on("error", recordConnectionError);
            return runLocked(connection, lockKey, work).pipe(
                Effect.mapError((error) => toLockLostError(videoId, connectionErrors, error)),
            );
        },
        (connection, exit) =>
            Effect.sync(() => {
                // A failed unlock must never return a locked connection to the pool.
                connection.removeListener("error", recordConnectionError);
                connection.release(Exit.isFailure(exit) || connectionErrors.length > 0);
            }),
    );

    return Effect.runPromise(locked);
}

/** A dead lock connection explains the failed unlock query better than its own error does. */
function toLockLostError(videoId: string, connectionErrors: Array<Error>, error: unknown): unknown {
    const connectionError = connectionErrors[0];

    if (connectionError === undefined) {
        return error;
    }

    return new VideoProcessingLockLostError(videoId, connectionError);
}
