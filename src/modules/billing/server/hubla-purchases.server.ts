import { createHash } from "node:crypto";
import { addMonths, subDays } from "date-fns";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { hublaPurchases } from "#/modules/billing/billing.schema";
import { HUBLA_PAYMENT_SUCCEEDED } from "#/modules/billing/model/hubla-event";
import type { HublaPurchaseEvent } from "#/modules/billing/model/hubla-event";
import { ACCESS_GRACE_DAYS } from "#/modules/billing/model/subscription-plan";
import { getEnvironment } from "#/shared/server/env.server";

const SUBSCRIPTION_CYCLE_MONTHS = 1;

export function hashBuyerEmail(email: string): string {
    return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export async function applyHublaPurchase(
    purchase: HublaPurchaseEvent,
    productId: string,
): Promise<void> {
    const { event, type } = purchase;
    const { invoice } = event;
    const { id, parentInvoiceId } = invoice;
    const key = { productId, invoiceId: parentInvoiceId ?? id };

    if (productId.trim().length === 0) {
        throw new Error("Hubla purchase requires a product ID");
    }

    if (type === HUBLA_PAYMENT_SUCCEEDED) {
        const { payer } = event.invoice;
        await db
            .insert(hublaPurchases)
            .values({ ...key, buyerEmailHash: hashBuyerEmail(payer.email) })
            .onConflictDoNothing({
                target: [hublaPurchases.productId, hublaPurchases.invoiceId],
            });
        return;
    }

    const refund = { buyerEmailHash: null, refundedAt: new Date() };
    await db
        .insert(hublaPurchases)
        .values({ ...key, ...refund })
        .onConflictDoUpdate({
            target: [hublaPurchases.productId, hublaPurchases.invoiceId],
            set: refund,
            setWhere: isNull(hublaPurchases.refundedAt),
        });
}

/** Purchases are matched by the verified account email, the only link Hubla gives us. */
async function findVerifiedEmailHash(userId: string): Promise<string | null> {
    if (userId.trim().length === 0) {
        return null;
    }

    const [account] = await db
        .select({ email: user.email })
        .from(user)
        .where(and(eq(user.id, userId), eq(user.emailVerified, true)))
        .limit(1);

    if (account === undefined) {
        return null;
    }

    return hashBuyerEmail(account.email);
}

async function hasPurchaseSince(
    productId: string,
    buyerEmailHash: string,
    paidAfter: Date | null,
): Promise<boolean> {
    const conditions = [
        eq(hublaPurchases.productId, productId),
        eq(hublaPurchases.buyerEmailHash, buyerEmailHash),
        isNull(hublaPurchases.refundedAt),
    ];

    if (paidAfter !== null) {
        conditions.push(gt(hublaPurchases.createdAt, paidAfter));
    }

    const rows = await db
        .select({ id: hublaPurchases.id })
        .from(hublaPurchases)
        .where(and(...conditions))
        .limit(1);

    return rows.length > 0;
}

/** The one-time Editor Oculto purchase: access for good, until a refund. */
export async function hasHublaAccess(userId: string): Promise<boolean> {
    const { HUBLA_PRODUCT_ID: productId } = getEnvironment();

    if (productId === undefined) {
        return false;
    }

    const buyerEmailHash = await findVerifiedEmailHash(userId);

    if (buyerEmailHash === null) {
        return false;
    }

    return await hasPurchaseSince(productId, buyerEmailHash, null);
}

/**
 * The monthly subscription: each paid invoice (the first one and every renewal) holds access for a
 * month plus the grace days, so a canceled or unpaid subscription ends on its own.
 */
export async function hasHublaSubscriptionAccess(userId: string): Promise<boolean> {
    const { HUBLA_SUBSCRIPTION_PRODUCT_ID: productId } = getEnvironment();

    if (productId === undefined) {
        return false;
    }

    const buyerEmailHash = await findVerifiedEmailHash(userId);

    if (buyerEmailHash === null) {
        return false;
    }

    const paidAfter = subDays(addMonths(new Date(), -SUBSCRIPTION_CYCLE_MONTHS), ACCESS_GRACE_DAYS);

    return await hasPurchaseSince(productId, buyerEmailHash, paidAfter);
}
