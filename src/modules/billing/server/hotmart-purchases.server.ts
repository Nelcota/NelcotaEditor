import { createHash } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { hotmartPurchases } from "#/modules/billing/billing.schema";
import { HOTMART_PURCHASE_APPROVED } from "#/modules/billing/model/hotmart-event";
import type { HotmartPurchaseEvent } from "#/modules/billing/model/hotmart-event";
import { getEnvironment } from "#/shared/server/env.server";

function hashBuyerEmail(email: string): string {
    return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export async function applyHotmartPurchase(event: HotmartPurchaseEvent): Promise<void> {
    const { product, purchase } = event.data;
    const key = { productId: product.id, transactionCode: purchase.transaction };

    if (event.event === HOTMART_PURCHASE_APPROVED) {
        await db
            .insert(hotmartPurchases)
            .values({ ...key, buyerEmailHash: hashBuyerEmail(event.data.buyer.email) })
            .onConflictDoNothing({
                target: [hotmartPurchases.productId, hotmartPurchases.transactionCode],
            });
        return;
    }

    const refund = { buyerEmailHash: null, refundedAt: new Date() };
    await db
        .insert(hotmartPurchases)
        .values({ ...key, ...refund })
        .onConflictDoUpdate({
            target: [hotmartPurchases.productId, hotmartPurchases.transactionCode],
            set: refund,
            setWhere: isNull(hotmartPurchases.refundedAt),
        });
}

export async function hasHotmartAccess(userId: string): Promise<boolean> {
    const { HOTMART_PRODUCT_ID: productId } = getEnvironment();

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
        .select({ id: hotmartPurchases.id })
        .from(hotmartPurchases)
        .where(
            and(
                eq(hotmartPurchases.productId, productId),
                eq(hotmartPurchases.buyerEmailHash, hashBuyerEmail(account.email)),
                isNull(hotmartPurchases.refundedAt),
            ),
        )
        .limit(1);

    return rows.length > 0;
}
