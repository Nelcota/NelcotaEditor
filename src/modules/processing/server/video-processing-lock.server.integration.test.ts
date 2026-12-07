import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, test, vi } from "vitest";
import { Client } from "pg";
import { z } from "zod";
import { db } from "#/db/database.server";
import { VideoProcessingLockLostError } from "#/modules/processing/model/video-processing-lock-lost-error";
import { runWithVideoProcessingLock } from "#/modules/processing/server/video-processing-lock.server";
import { getEnvironment } from "#/shared/server/env.server";

// Runs against the test database from .env.test: bun run test:integration

const lockHolderSchema = z.object({ pid: z.number() });

// A bigint advisory lock keeps its low 32 bits in pg_locks.objid.
const FIND_LOCK_HOLDER_QUERY = `select pid from pg_locks
    where locktype = 'advisory'
    and objid = (hashtext($1)::bigint & 4294967295)::oid`;

/** Kills the connection holding the video's lock, as a database restart would. */
async function terminateLockConnection(videoId: string): Promise<void> {
    const adminClient = new Client({ connectionString: getEnvironment().DATABASE_URL });
    await adminClient.connect();

    try {
        const result = await adminClient.query(FIND_LOCK_HOLDER_QUERY, [
            `video-process:${videoId}`,
        ]);
        const { pid } = lockHolderSchema.parse(result.rows[0]);
        await adminClient.query("select pg_terminate_backend($1)", [pid]);
    } finally {
        await adminClient.end();
    }
}

describe("runWithVideoProcessingLock", () => {
    afterAll(async () => {
        await db.$client.end();
    });

    test("fails the run when the lock connection dies while the work runs", async () => {
        const videoId = randomUUID();
        const work = vi.fn(async () => {
            await terminateLockConnection(videoId);
        });

        const run = runWithVideoProcessingLock(videoId, work);

        await expect(run).rejects.toBeInstanceOf(VideoProcessingLockLostError);
        expect(work).toHaveBeenCalledOnce();
    });

    test("runs the video again after its lock connection died", async () => {
        const videoId = randomUUID();
        const lostRun = runWithVideoProcessingLock(videoId, async () => {
            await terminateLockConnection(videoId);
        });
        await expect(lostRun).rejects.toBeInstanceOf(VideoProcessingLockLostError);

        const hasRun = await runWithVideoProcessingLock(videoId, async () => {});

        expect(hasRun).toBe(true);
    });
});
