import { createHash } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { hublaPurchases } from "#/modules/billing/billing.schema";
import { HUBLA_PAYMENT_SUCCEEDED } from "#/modules/billing/model/hubla-event";
import type { HublaPurchaseEvent } from "#/modules/billing/model/hubla-event";
import { getEnvironment } from "#/shared/server/env.server";

function hashBuyerEmail(email: string): string {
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

export async function hasHublaAccess(userId: string): Promise<boolean> {
    const { HUBLA_PRODUCT_ID: productId } = getEnvironment();

    if (productId === undefined || userId.trim().length === 0) {
        return false;
    }

    const [account] = await db
        .select({ email: user.email })
        .from(user)
        .where(and(eq(user.id, userId), eq(user.emailVerified, true)))
        .limit(1);

    if (account === undefined) {
        return false;
    }

    const rows = await db
        .select({ id: hublaPurchases.id })
        .from(hublaPurchases)
        .where(
            and(
                eq(hublaPurchases.productId, productId),
                eq(hublaPurchases.buyerEmailHash, hashBuyerEmail(account.email)),
                isNull(hublaPurchases.refundedAt),
            ),
        )
        .limit(1);

    return rows.length > 0;
}
