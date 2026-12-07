import { PgBoss } from "pg-boss";
import { TEST_DATABASE_SUFFIX, readTestEnvironment } from "./test-environment";

/**
 * The migrations only create our tables; pg-boss creates its own schema when it first starts.
 * Tests that read pgboss.job would otherwise depend on an earlier file having started the queue,
 * and the file order changes as files grow.
 */
export async function setup(): Promise<void> {
    const connectionString = readTestEnvironment().DATABASE_URL ?? "";

    if (connectionString.endsWith(TEST_DATABASE_SUFFIX) === false) {
        throw new Error("Tests only run against the nelcota_test database. Run `bun run setup`.");
    }

    const jobQueue = new PgBoss({ connectionString, supervise: false, schedule: false });
    await jobQueue.start();
    await jobQueue.stop({ graceful: false });
}
