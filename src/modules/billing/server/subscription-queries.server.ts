import { eq } from "drizzle-orm";
import { db } from "#/db/database.server";
import { subscriptions } from "#/modules/billing/billing.schema";
import {
    hasHublaAccess,
    hasHublaSubscriptionAccess,
} from "#/modules/billing/server/hubla-purchases.server";
import { findNextChargeDate, hasPaidAccess } from "#/modules/billing/model/subscription-view";
import type { SubscriptionView } from "#/modules/billing/model/subscription-view";

function toNextChargeOn(paidUntil: Date | null, now: Date): string | null {
    if (paidUntil === null) {
        return null;
    }

    return findNextChargeDate(paidUntil, now).toISOString();
}

export async function findSubscriptionView(userId: string): Promise<SubscriptionView | null> {
    const [row] = await db
        .select({
            status: subscriptions.status,
            paidUntil: subscriptions.paidUntil,
            checkoutExpiresAt: subscriptions.checkoutExpiresAt,
        })
        .from(subscriptions)
        .where(eq(subscriptions.userId, userId));

    if (row === undefined) {
        return null;
    }

    const paidUntil = row.paidUntil;
    const now = new Date();

    return {
        status: row.status,
        hasAccess: hasPaidAccess(paidUntil, now),
        paidUntil: paidUntil?.toISOString() ?? null,
        nextChargeOn: toNextChargeOn(paidUntil, now),
        checkoutExpiresAt: row.checkoutExpiresAt.toISOString(),
    };
}

/** Whether the person may use the formats reserved for subscribers. */
export async function hasSubscriberAccess(userId: string): Promise<boolean> {
    const subscription = await findSubscriptionView(userId);

    if (subscription?.hasAccess === true) {
        return true;
    }

    if ((await hasHublaAccess(userId)) === true) {
        return true;
    }

    return await hasHublaSubscriptionAccess(userId);
}
