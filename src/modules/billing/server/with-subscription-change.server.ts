import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import type { PoolClient } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { z } from "zod";
import { db } from "#/db/database.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

const lockRowSchema = z.object({ acquired: z.boolean() });
type BillingDatabase = Pick<typeof db, "select" | "insert" | "update" | "transaction" | "execute">;

/** Serializes provider mutations across replicas without holding a database transaction open. */
export async function withSubscriptionChange<Result>(
    userId: string,
    work: (database: BillingDatabase) => Promise<Result>,
): Promise<Result> {
    if (userId.trim().length === 0) {
        throw new RangeError("A subscription change needs an account id");
    }

    const lockKey = `billing:${userId}`;
    let shouldDiscard = true;
    const change = Effect.acquireUseRelease(
        attempt(() => db.$client.connect()),
        (connection) =>
            Effect.gen(function* () {
                const acquired = yield* attempt(() => trySubscriptionLock(connection, lockKey));
                if (acquired === false) {
                    shouldDiscard = false;
                    return yield* Effect.fail(
                        new UserFacingError(
                            "Já estamos atualizando sua assinatura. Tente novamente em instantes.",
                        ),
                    );
                }

                const unlock = attempt(async () => {
                    await connection.query("select pg_advisory_unlock(hashtextextended($1, 0))", [
                        lockKey,
                    ]);
                    shouldDiscard = false;
                });
                return yield* Effect.onExit(
                    attempt(() => work(drizzle({ client: connection }))),
                    () => unlock,
                );
            }),
        (connection) => Effect.sync(() => connection.release(shouldDiscard)),
    );

    return Effect.runPromise(change);
}

async function trySubscriptionLock(connection: PoolClient, lockKey: string): Promise<boolean> {
    const result = await connection.query(
        "select pg_try_advisory_lock(hashtextextended($1, 0)) as acquired",
        [lockKey],
    );
    const parsed = lockRowSchema.safeParse(result.rows[0]);

    if (parsed.success === false) {
        throw parsed.error;
    }

    return parsed.data.acquired;
}
