import { and, eq } from "drizzle-orm";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { hasSubscriberAccess } from "#/modules/billing/server/subscription-queries.server";
import { getEnvironment } from "#/shared/server/env.server";

async function hasEditorTrialAccess(userId: string): Promise<boolean> {
    const { EDITOR_TRIAL_EMAILS: emails, EDITOR_TRIAL_EXPIRES_AT: expiresAt } = getEnvironment();

    if (emails === undefined || expiresAt === undefined || Date.now() >= expiresAt) {
        return false;
    }

    const [account] = await db
        .select({ email: user.email })
        .from(user)
        .where(and(eq(user.id, userId), eq(user.emailVerified, true)))
        .limit(1);

    return account !== undefined && emails.includes(account.email.trim().toLowerCase());
}

export async function hasEditorAccess(userId: string): Promise<boolean> {
    if (userId.trim().length === 0) {
        return false;
    }

    if (getEnvironment().HUBLA_PRODUCT_ID === undefined) {
        return true;
    }

    return (await hasEditorTrialAccess(userId)) || (await hasSubscriberAccess(userId));
}
