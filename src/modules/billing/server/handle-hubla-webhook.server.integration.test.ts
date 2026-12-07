import { randomUUID } from "node:crypto";
import { subDays } from "date-fns";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

const HUBLA = vi.hoisted(() => {
    const productId = "e6379181-0d67-4d2b-adc0-fe580bb0a06c";
    const subscriptionProductId = "y3PkNjrIVMhCxWBcKLf1";
    const token = "test-hubla-webhook-token";
    process.env.HUBLA_PRODUCT_ID = productId;
    process.env.HUBLA_SUBSCRIPTION_PRODUCT_ID = subscriptionProductId;
    process.env.HUBLA_WEBHOOK_TOKEN = token;
    return { productId, subscriptionProductId, token };
});

import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { hublaPurchases, subscriptions } from "#/modules/billing/billing.schema";
import {
    HUBLA_PAYMENT_SUCCEEDED,
    HUBLA_INVOICE_REFUNDED,
} from "#/modules/billing/model/hubla-event";
import { hasEditorAccess } from "#/modules/billing/server/editor-access.server";
import { handleHublaWebhook } from "#/modules/billing/server/handle-hubla-webhook.server";
import { logger } from "#/shared/server/logger.server";

function createBuyerEmail(): string {
    return `hubla-${randomUUID()}@example.com`;
}

async function createAccount(email: string, emailVerified = true): Promise<string> {
    const userId = randomUUID();
    await db.insert(user).values({ id: userId, email, name: "Ana Teste", emailVerified });
    return userId;
}

function postEvent(body: unknown, headers: Record<string, string> = {}): Promise<Response> {
    const request = new Request("http://localhost/api/webhooks/hubla", {
        method: "POST",
        headers: {
            "x-hubla-token": HUBLA.token,
            "x-hubla-delivery-mode": "standard",
            "x-hubla-sandbox": "false",
            "Content-Type": "application/json",
            ...headers,
        },
        body: JSON.stringify(body),
    });
    return handleHublaWebhook(request);
}

function approved(invoiceId: string, email: string, productIds = [HUBLA.productId]): unknown {
    return {
        version: "2.0.0",
        type: HUBLA_PAYMENT_SUCCEEDED,
        event: {
            products: productIds.map((id) => ({ id })),
            invoice: { id: invoiceId, parentInvoiceId: null, status: "paid", payer: { email } },
            user: { email: createBuyerEmail() },
        },
    };
}

function refunded(invoiceId: string, parentInvoiceId: string | null = null): unknown {
    return {
        version: "2.0.0",
        type: HUBLA_INVOICE_REFUNDED,
        event: {
            products: [{ id: HUBLA.productId }],
            invoice: { id: invoiceId, parentInvoiceId, status: "refunded" },
        },
    };
}

function approvedMonth(invoiceId: string, email: string): unknown {
    return approved(invoiceId, email, [HUBLA.subscriptionProductId]);
}

async function backdatePayment(invoiceId: string, days: number): Promise<void> {
    await db
        .update(hublaPurchases)
        .set({ createdAt: subDays(new Date(), days) })
        .where(eq(hublaPurchases.invoiceId, invoiceId));
}

afterEach(() => {
    vi.restoreAllMocks();
});

afterAll(async () => {
    await db.$client.end();
});

describe("Hubla Editor Oculto access", () => {
    it("grants access after approval and revokes access after refund", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const invoiceId = randomUUID();

        expect(await hasEditorAccess(accountId)).toBe(false);
        expect((await postEvent(approved(invoiceId, email.toUpperCase()))).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(true);
        expect((await postEvent(refunded(invoiceId))).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(false);
    });

    it("keeps a purchase sent before sign-up and requires a verified matching email", async () => {
        const email = createBuyerEmail();
        const invoiceId = randomUUID();
        expect((await postEvent(approved(invoiceId, email))).status).toBe(200);

        const accountId = await createAccount(email, false);
        const otherAccountId = await createAccount(createBuyerEmail());
        expect(await hasEditorAccess(accountId)).toBe(false);
        expect(await hasEditorAccess(otherAccountId)).toBe(false);

        await db.update(user).set({ emailVerified: true }).where(eq(user.id, accountId));
        expect(await hasEditorAccess(accountId)).toBe(true);
    });

    it("never restores a refunded invoice when approval arrives late or is repeated", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const invoiceId = randomUUID();
        const approval = approved(invoiceId, email);
        const refund = refunded(invoiceId);

        expect((await postEvent(refund)).status).toBe(200);
        expect((await postEvent(approval)).status).toBe(200);
        expect((await postEvent(refund)).status).toBe(200);
        expect((await postEvent(approval)).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(false);

        const rows = await db
            .select()
            .from(hublaPurchases)
            .where(eq(hublaPurchases.invoiceId, invoiceId));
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

    it("grants access for the selected product in a bundle and matches the original invoice", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const invoiceId = randomUUID();

        expect(
            (await postEvent(approved(invoiceId, email, [randomUUID(), HUBLA.productId]))).status,
        ).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(true);
        expect((await postEvent(refunded(randomUUID(), invoiceId))).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(false);
    });

    it("rejects invalid authentication and compatibility mode and ignores other products", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const invoiceId = randomUUID();
        const event = approved(invoiceId, email);

        expect((await postEvent(event, { "x-hubla-token": "incorrect" })).status).toBe(401);
        expect((await postEvent(event, { "x-hubla-delivery-mode": "compatibility" })).status).toBe(
            400,
        );
        expect((await postEvent({ type: HUBLA_PAYMENT_SUCCEEDED })).status).toBe(400);
        expect((await postEvent(approved(invoiceId, email, [randomUUID()]))).status).toBe(200);
        expect((await postEvent({ type: "invoice.payment_failed" })).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(false);
    });

    it("logs each refused delivery without its payload", async () => {
        const warn = vi.spyOn(logger, "warn");
        const email = createBuyerEmail();
        const event = approved(randomUUID(), email);

        await postEvent(event, { "x-hubla-token": "incorrect" });
        await postEvent(event, { "x-hubla-delivery-mode": "compatibility" });
        await postEvent({ type: HUBLA_PAYMENT_SUCCEEDED, event: { secret: email } });

        expect(warn.mock.calls).toEqual([
            ["hubla webhook refused: wrong token"],
            ["hubla webhook refused: unexpected delivery headers"],
            [{ type: HUBLA_PAYMENT_SUCCEEDED }, "hubla webhook refused: unexpected purchase body"],
        ]);
    });

    it("acknowledges rule tests and ignores partial refunds without changing access", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const invoiceId = randomUUID();
        const sandboxHeaders = { "x-hubla-sandbox": "true" };

        expect((await postEvent(approved(invoiceId, email), sandboxHeaders)).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(false);
        expect((await postEvent(approved(invoiceId, email))).status).toBe(200);
        expect((await postEvent(refunded(invoiceId), sandboxHeaders)).status).toBe(200);
        expect(
            (
                await postEvent({
                    type: "invoice.status_updated",
                    event: { invoice: { id: invoiceId, status: "refunded" } },
                })
            ).status,
        ).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(true);
    });
});

describe("Hubla monthly subscription access", () => {
    it("grants access for a month after a paid subscription invoice", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const invoiceId = randomUUID();

        expect((await postEvent(approvedMonth(invoiceId, email))).status).toBe(200);
        expect(await hasEditorAccess(accountId)).toBe(true);
    });

    it("ends access when no renewal was paid after the month and the grace days", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const invoiceId = randomUUID();
        await postEvent(approvedMonth(invoiceId, email));
        await backdatePayment(invoiceId, 40);

        expect(await hasEditorAccess(accountId)).toBe(false);
    });

    it("keeps access when a renewal invoice is paid", async () => {
        const email = createBuyerEmail();
        const accountId = await createAccount(email);
        const firstInvoiceId = randomUUID();
        await postEvent(approvedMonth(firstInvoiceId, email));
        await backdatePayment(firstInvoiceId, 40);

        await postEvent(approvedMonth(randomUUID(), email));

        expect(await hasEditorAccess(accountId)).toBe(true);
    });
});
