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

    const connection = await db.$client.connect();
    let shouldDiscard = true;
    const lockKey = `billing:${userId}`;

    try {
        const result = await connection.query(
            "select pg_try_advisory_lock(hashtextextended($1, 0)) as acquired",
            [lockKey],
        );
        const { acquired } = lockRowSchema.parse(result.rows[0]);

        if (acquired === false) {
            shouldDiscard = false;
            throw new UserFacingError(
                "Já estamos atualizando sua assinatura. Tente novamente em instantes.",
            );
        }

        try {
            return await work(drizzle({ client: connection }));
        } finally {
            await connection.query("select pg_advisory_unlock(hashtextextended($1, 0))", [lockKey]);
            shouldDiscard = false;
        }
    } finally {
        connection.release(shouldDiscard);
    }
}
