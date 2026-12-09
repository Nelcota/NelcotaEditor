import type { Environment } from "#/shared/server/env.server";

// node-postgres's default pool size, kept free for queries.
const CONNECTIONS_FOR_QUERIES = 10;
// The Studio clip render queue runs one video at a time beside the processing queue, and it holds
// the same processing lock.
const STUDIO_RENDERS_AT_ONCE = 1;

type PoolSettings = Pick<Environment, "DATABASE_POOL_SIZE" | "PROCESS_ROLE" | "WORKER_CONCURRENCY">;

/**
 * Every video the worker runs holds one connection for its whole run (the processing lock), so
 * without an explicit size its pool grows by those runs; otherwise they would starve their own
 * progress updates. The web server holds no lock.
 */
export function resolveDatabasePoolSize(settings: PoolSettings): number {
    const explicitSize = settings.DATABASE_POOL_SIZE;

    if (explicitSize !== undefined) {
        return explicitSize;
    }

    if (settings.PROCESS_ROLE === "web") {
        return CONNECTIONS_FOR_QUERIES;
    }

    return settings.WORKER_CONCURRENCY + STUDIO_RENDERS_AT_ONCE + CONNECTIONS_FOR_QUERIES;
}
