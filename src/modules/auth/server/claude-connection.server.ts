import { and, eq, isNull, lte, min, or } from "drizzle-orm";
import { db } from "#/db/database.server";
import {
    oauthAccessToken,
    oauthConsent,
    oauthRefreshToken,
    user,
} from "#/modules/auth/auth.schema";

/**
 * When the person first let a Claude in, or null when none is. Consent is stored the moment the
 * person approves on the consent page, so it marks the connection even before the first call.
 */
export async function findClaudeConnectedAt(userId: string): Promise<Date | null> {
    const rows = await db
        .select({ connectedAt: min(oauthConsent.createdAt) })
        .from(oauthConsent)
        .where(eq(oauthConsent.userId, userId));

    return rows[0]?.connectedAt ?? null;
}

/**
 * Whether an active account still lets this client in. The JWT is checked without the database,
 * so /api/mcp checks account status and consent on every call instead of waiting for token expiry.
 */
export async function hasClaudeConsent(userId: string, clientId: string): Promise<boolean> {
    const rows = await db
        .select({ id: oauthConsent.id })
        .from(oauthConsent)
        .innerJoin(user, eq(user.id, oauthConsent.userId))
        .where(
            and(
                eq(oauthConsent.userId, userId),
                eq(oauthConsent.clientId, clientId),
                or(isNull(user.banned), eq(user.banned, false), lte(user.banExpires, new Date())),
            ),
        )
        .limit(1);

    return rows.length > 0;
}

/**
 * Cuts every Claude off the person's account at once: its tokens stop working on the next call,
 * and connecting again asks for consent again.
 */
export async function disconnectClaude(userId: string): Promise<void> {
    await db.transaction(async (transaction) => {
        await transaction.delete(oauthAccessToken).where(eq(oauthAccessToken.userId, userId));
        await transaction.delete(oauthRefreshToken).where(eq(oauthRefreshToken.userId, userId));
        await transaction.delete(oauthConsent).where(eq(oauthConsent.userId, userId));
    });
}
