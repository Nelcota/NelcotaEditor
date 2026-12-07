import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { PgBoss } from "pg-boss";
import { z } from "zod";

/**
 * Production migration step. The owner role applies the schema; the web server and the worker
 * connect as roles that can only read and write rows, so a bug or an injection there cannot
 * drop or alter a table.
 */

const MIGRATIONS_FOLDER = "./drizzle";
const JOB_QUEUE_SCHEMA = "pgboss";
const ROLE_NAME_PATTERN = /^[a-z_][a-z0-9_]*$/;
const MIN_PASSWORD_LENGTH = 24;

/**
 * Better Auth's sessions, credentials, tokens and signing keys. The worker handles files from the
 * internet and never reads these, so a compromised worker cannot take over an account.
 */
const WORKER_HIDDEN_TABLES = [
    "session",
    "account",
    "verification",
    "jwks",
    "oauth_access_token",
    "oauth_refresh_token",
    "oauth_consent",
] as const;

const environmentSchema = z
    .object({
        MIGRATION_DATABASE_URL: z.string().trim().min(1),
        APP_DATABASE_USER: z.string().trim().regex(ROLE_NAME_PATTERN),
        APP_DATABASE_PASSWORD: z.string().min(MIN_PASSWORD_LENGTH),
        WORKER_DATABASE_USER: z.string().trim().regex(ROLE_NAME_PATTERN),
        WORKER_DATABASE_PASSWORD: z.string().min(MIN_PASSWORD_LENGTH),
    })
    .refine((environment) => environment.WORKER_DATABASE_USER !== environment.APP_DATABASE_USER, {
        path: ["WORKER_DATABASE_USER"],
        message: "The worker needs its own role",
    });

type MigrationEnvironment = z.infer<typeof environmentSchema>;

interface RoleCredentials {
    roleName: string;
    password: string;
}

function readEnvironment(): MigrationEnvironment {
    const result = environmentSchema.safeParse(process.env);

    if (result.success === false) {
        const variableNames = result.error.issues.map((issue) => issue.path.join("."));
        throw new Error(`Invalid or missing environment variables: ${variableNames.join(", ")}`);
    }

    return result.data;
}

/** Installs or upgrades pg-boss's tables now, so the app role never needs to create them. */
async function installJobQueueSchema(connectionString: string): Promise<void> {
    const jobQueue = new PgBoss({ connectionString, supervise: false, schedule: false });
    await jobQueue.start();
    await jobQueue.stop({ graceful: false });
}

/** Creates the role, or resets its password so the deploy settings stay the source of truth. */
async function upsertRole(client: Client, credentials: RoleCredentials): Promise<void> {
    const roleName = client.escapeIdentifier(credentials.roleName);
    const password = client.escapeLiteral(credentials.password);
    const existing = await client.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [
        credentials.roleName,
    ]);

    if (existing.rowCount === 0) {
        await client.query(`CREATE ROLE ${roleName} LOGIN PASSWORD ${password}`);
        return;
    }

    await client.query(`ALTER ROLE ${roleName} LOGIN PASSWORD ${password}`);
}

/** Rows only: no CREATE, ALTER or DROP on any schema. Re-run on every deploy for new tables. */
async function grantRowAccess(client: Client, roleName: string): Promise<void> {
    const databaseName = client.database;

    if (databaseName === undefined) {
        throw new Error("MIGRATION_DATABASE_URL names no database");
    }

    const role = client.escapeIdentifier(roleName);
    const database = client.escapeIdentifier(databaseName);
    const schemas = `public, ${client.escapeIdentifier(JOB_QUEUE_SCHEMA)}`;

    await client.query(`GRANT CONNECT ON DATABASE ${database} TO ${role}`);
    await client.query(`GRANT USAGE ON SCHEMA ${schemas} TO ${role}`);
    await client.query(
        `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ${schemas} TO ${role}`,
    );
    await client.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA ${schemas} TO ${role}`);
    await client.query(`GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA ${schemas} TO ${role}`);
}

/** Runs after grantRowAccess on every deploy, since that grant covers every table again. */
async function revokeWorkerHiddenTables(client: Client, roleName: string): Promise<void> {
    const role = client.escapeIdentifier(roleName);
    const tables = WORKER_HIDDEN_TABLES.map((table) => client.escapeIdentifier(table)).join(", ");

    await client.query(`REVOKE ALL ON TABLE ${tables} FROM ${role}`);
}

async function setUpAppRole(client: Client, environment: MigrationEnvironment): Promise<void> {
    const roleName = environment.APP_DATABASE_USER;
    await upsertRole(client, { roleName, password: environment.APP_DATABASE_PASSWORD });
    await grantRowAccess(client, roleName);
}

async function setUpWorkerRole(client: Client, environment: MigrationEnvironment): Promise<void> {
    const roleName = environment.WORKER_DATABASE_USER;
    await upsertRole(client, { roleName, password: environment.WORKER_DATABASE_PASSWORD });
    await grantRowAccess(client, roleName);
    await revokeWorkerHiddenTables(client, roleName);
}

async function migrateDatabase(): Promise<void> {
    const environment = readEnvironment();
    const client = new Client({ connectionString: environment.MIGRATION_DATABASE_URL });
    await client.connect();

    try {
        await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER });
        console.log("Drizzle migrations applied");
        await installJobQueueSchema(environment.MIGRATION_DATABASE_URL);
        console.log("Job queue schema ready");
        await setUpAppRole(client, environment);
        // Fixed lines: the settings object also holds the passwords.
        console.log("App role can read and write rows");
        await setUpWorkerRole(client, environment);
        console.log("Worker role can read and write rows, except Better Auth secrets");
    } finally {
        await client.end();
    }
}

await migrateDatabase();
