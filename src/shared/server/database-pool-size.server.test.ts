import { describe, expect, it } from "vitest";
import { resolveDatabasePoolSize } from "#/shared/server/database-pool-size.server";

describe("resolveDatabasePoolSize", () => {
    it("uses the explicit size when one is set", () => {
        const size = resolveDatabasePoolSize({
            DATABASE_POOL_SIZE: 14,
            PROCESS_ROLE: "worker",
            WORKER_CONCURRENCY: 4,
        });

        expect(size).toBe(14);
    });

    it("gives the web server node-postgres's default, since it holds no processing lock", () => {
        const size = resolveDatabasePoolSize({
            DATABASE_POOL_SIZE: undefined,
            PROCESS_ROLE: "web",
            WORKER_CONCURRENCY: 2,
        });

        expect(size).toBe(10);
    });

    it("adds a connection for every locked run the worker may hold", () => {
        const size = resolveDatabasePoolSize({
            DATABASE_POOL_SIZE: undefined,
            PROCESS_ROLE: "worker",
            WORKER_CONCURRENCY: 2,
        });

        expect(size).toBe(13);
    });
});
