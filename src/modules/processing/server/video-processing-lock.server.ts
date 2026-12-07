import type { PoolClient } from "pg";
import { z } from "zod";
import { db } from "#/db/database.server";
import { VideoProcessingLockLostError } from "#/modules/processing/model/video-processing-lock-lost-error";

const VIDEO_PROCESSING_LOCK_PREFIX = "video-process:";

const lockRowSchema = z.object({ isLocked: z.boolean() });

/** Runs the work holding the lock, then fails the run if the lock's connection died meanwhile. */
async function runLocked(
    connection: PoolClient,
    lockKey: string,
    work: () => Promise<void>,
): Promise<boolean> {
    const result = await connection.query(
        'select pg_try_advisory_lock(hashtext($1)) as "isLocked"',
        [lockKey],
    );
    const lockRow = lockRowSchema.parse(result.rows[0]);

    if (lockRow.isLocked === false) {
        return false;
    }

    try {
        await work();
    } finally {
        await connection.query("select pg_advisory_unlock(hashtext($1))", [lockKey]);
    }

    return true;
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
    const connection = await db.$client.connect();
    const connectionErrors: Array<Error> = [];
    // A checked-out client has no pool listener: without this one, the connection dying mid-run
    // (a database restart) would be an unhandled error that exits the worker.
    const recordConnectionError = (error: Error): void => {
        connectionErrors.push(error);
    };
    connection.on("error", recordConnectionError);
    let releaseError: Error | undefined = undefined;

    try {
        return await runLocked(connection, lockKey, work);
    } catch (error) {
        // The unlock may not have run (or the connection broke); destroying the connection is the
        // one way to be sure the lock goes with it instead of returning to the pool.
        releaseError = new Error(`Dropping the processing lock connection of video ${videoId}`, {
            cause: error,
        });
        throw toLockLostError(videoId, connectionErrors, error);
    } finally {
        connection.removeListener("error", recordConnectionError);
        connection.release(releaseError);
    }
}

/** A dead lock connection explains the failed unlock query better than its own error does. */
function toLockLostError(videoId: string, connectionErrors: Array<Error>, error: unknown): unknown {
    const connectionError = connectionErrors[0];

    if (connectionError === undefined) {
        return error;
    }

    return new VideoProcessingLockLostError(videoId, connectionError);
}
