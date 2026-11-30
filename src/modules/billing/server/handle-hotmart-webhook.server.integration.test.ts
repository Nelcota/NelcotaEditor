import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

const HOTMART = vi.hoisted(() => {
    const productId = 12345;
    const token = "test-hotmart-webhook-token";
    process.env.HOTMART_PRODUCT_ID = String(productId);
    process.env.HOTMART_WEBHOOK_TOKEN = token;
    return { productId, token };
});

import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { hotmartPurchases, subscriptions } from "#/modules/billing/billing.schema";
import {
    HOTMART_PURCHASE_APPROVED,
    HOTMART_PURCHASE_REFUNDED,
} from "#/modules/billing/model/hotmart-event";
import { hasEditorAccess } from "#/modules/billing/server/editor-access.server";
import { handleHotmartWebhook } from "#/modules/billing/server/handle-hotmart-webhook.server";

function createBuyerEmail(): string {
    return `hotmart-${randomUUID()}@example.com`;
}

async function createAccount(email: string, emailVerified = true): Promise<string> {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email, name: "Ana Teste", emailVerified });
    return userId;
}

function postEvent(body: unknown, token = HOTMART.token): Promise<Response> {
    const request = new Request("http://localhost/api/webhooks/hotmart", {
        method: "POST",
        headers: { "X-Hotmart-Hottok": token, "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    return handleHotmartWebhook(request);
}

function approved(transaction: string, email: string, productId = HOTMART.productId): unknown {
    return {
        id: randomUUID(),
        version: "2.0.0",
        event: HOTMART_PURCHASE_APPROVED,
        data: { product: { id: productId }, purchase: { transaction }, buyer: { email } },
    };
}

function refunded(transaction: string): unknown {
    return {
        id: randomUUID(),
        version: "2.0.0",
        event: HOTMART_PURCHASE_REFUNDED,
        data: { product: { id: HOTMART.productId }, purchase: { transaction } },
    };
}

afterAll(async () => {
    await db.$client.end();
});

describe("Hotmart Editor Oculto access", () => {
    it("grants access after approval and revokes access after refund", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const transaction = randomUUID();

        expect(await hasEditorAccess(accountId)).toBe(false);
        expect((await postEvent(approved(transaction, email.toUpperCase()))).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(true);
        expect((await postEvent(refunded(transaction))).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(false);
    });

    it("keeps a purchase sent before sign-up and requires a verified matching email", async () => {
        const email = createBuyerEmail();
        const transaction = randomUUID();
        expect((await postEvent(approved(transaction, email))).status).toBe(200);

        const accountId = await createAccount(email, false);
        const otherAccountId = await createAccount(createBuyerEmail());
        expect(await hasEditorAccess(accountId)).toBe(false);
        expect(await hasEditorAccess(otherAccountId)).toBe(false);

        await db.update(user).set({ emailVerified: true }).where(eq(user.id, accountId));
        expect(await hasEditorAccess(accountId)).toBe(true);
    });

    it("never restores a refunded transaction when approval arrives late or is repeated", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const transaction = randomUUID();
        const approval = approved(transaction, email);
        const refund = refunded(transaction);

        expect((await postEvent(refund)).status).toBe(200);
        expect((await postEvent(approval)).status).toBe(200);
        expect((await postEvent(refund)).status).toBe(200);
        expect((await postEvent(approval)).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(false);

        const rows = await db
            .select()
            .from(hotmartPurchases)
            .where(eq(hotmartPurchases.transactionCode, transaction));
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ buyerEmailHash: null, refundedAt: expect.any(Date) });
    });

    it("keeps access from another valid purchase or paid Asaas subscription", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const first = randomUUID();
        const second = randomUUID();
        await postEvent(approved(first, email));
        await postEvent(approved(second, email));
        await postEvent(refunded(first));

        expect(await hasEditorAccess(accountId)).toBe(true);

        const paidUntil = new Date("2099-01-01");
        await db.insert(subscriptions).values({
            userId: accountId,
            status: "active",
            paidUntil,
            checkoutId: randomUUID(),
            checkoutExpiresAt: paidUntil,
        });
        await postEvent(refunded(second));

        expect(await hasEditorAccess(accountId)).toBe(true);
    });

    it("rejects an invalid token and ignores other products and event types", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const transaction = randomUUID();
        const event = approved(transaction, email);

        expect((await postEvent(event, "incorrect")).status).toBe(401);
        expect((await postEvent({ event: HOTMART_PURCHASE_APPROVED })).status).toBe(400);
        expect((await postEvent(approved(transaction, email, HOTMART.productId + 1))).status).toBe(
            200,
        );
        expect((await postEvent({ event: "PURCHASE_BILLET_PRINTED" })).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(false);
    });
});
