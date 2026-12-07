import { and, eq } from "drizzle-orm";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { isEditorOpenWithoutPurchase } from "#/modules/billing/server/editor-open-without-purchase.server";
import { hasSubscriberAccess } from "#/modules/billing/server/subscription-queries.server";
import { getEnvironment } from "#/shared/server/env.server";

// Checked as the web server loads this, so a production deploy without Hubla fails at once.
isEditorOpenWithoutPurchase(getEnvironment());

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

    if (isEditorOpenWithoutPurchase(getEnvironment()) === true) {
        return true;
    }

    return (await hasEditorTrialAccess(userId)) || (await hasSubscriberAccess(userId));
}
