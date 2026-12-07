import { afterAll, describe, expect, test, vi } from "vitest";
import { Client } from "pg";
import { z } from "zod";
import { db } from "#/db/database.server";
import { getEnvironment } from "#/shared/server/env.server";
import { logger } from "#/shared/server/logger.server";

// Runs against the test database from .env.test: bun run test:integration

const backendRowSchema = z.object({ pid: z.number() });

async function terminateBackend(pid: number): Promise<void> {
    const adminClient = new Client({ connectionString: getEnvironment().DATABASE_URL });
    await adminClient.connect();

    try {
        await adminClient.query("select pg_terminate_backend($1)", [pid]);
    } finally {
        await adminClient.end();
    }
}

describe("database pool", () => {
    afterAll(async () => {
        await db.$client.end();
    });

    test("logs an idle connection that dies instead of exiting the process", async () => {
        const logError = vi.spyOn(logger, "error");
        const connection = await db.$client.connect();
        const result = await connection.query("select pg_backend_pid() as pid");
        const { pid } = backendRowSchema.parse(result.rows[0]);
        connection.release();

        await terminateBackend(pid);

        await vi.waitFor(() => {
            expect(logError).toHaveBeenCalledWith(
                expect.objectContaining({ error: expect.any(Error) }),
                "Idle database connection failed",
            );
        });
        logError.mockRestore();
    });
});
