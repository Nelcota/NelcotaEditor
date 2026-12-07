import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const WEBHOOK_TOKEN = vi.hoisted(() => {
    const token = "test-asaas-webhook-token-0123456789abcdef";
    process.env.ASAAS_WEBHOOK_TOKEN = token;
    return token;
});

import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { asaasWebhookEvents, subscriptions } from "#/modules/billing/billing.schema";
import { deleteAsaasSubscription } from "#/modules/billing/server/asaas-client.server";
import { handleAsaasWebhook } from "#/modules/billing/server/handle-asaas-webhook.server";

// Runs against the test database from .env.test: bun run test:integration
// Asaas is the external system; its adapter is replaced.
vi.mock(import("#/modules/billing/server/asaas-client.server"), async (importOriginal) => ({
    ...(await importOriginal()),
    deleteAsaasSubscription: vi.fn(),
}));

beforeEach(() => {
    vi.mocked(deleteAsaasSubscription).mockReset();
    vi.mocked(deleteAsaasSubscription).mockResolvedValue();
});

async function createSubscriber(): Promise<{ userId: string; checkoutId: string }> {
    const userId = randomUUID();
    const checkoutId = `chk_${randomUUID()}`;
    await db.insert(user).values({
        id: userId,
        name: "Ana Teste",
        email: `billing-${userId}@example.com`,
        emailVerified: true,
    });
    await db.insert(subscriptions).values({
        userId,
        checkoutId,
        checkoutExpiresAt: new Date(Date.now() + 3_600_000),
    });

    return { userId, checkoutId };
}

function postEvent(
    body: Record<string, unknown>,
    token: string = WEBHOOK_TOKEN,
): Promise<Response> {
    return handleAsaasWebhook(
        new Request("http://localhost/api/webhooks/asaas", {
            method: "POST",
            headers: { "asaas-access-token": token, "Content-Type": "application/json" },
            body: JSON.stringify({ id: `evt_${randomUUID()}`, ...body }),
        }),
    );
}

async function readSubscription(
    userId: string,
): Promise<typeof subscriptions.$inferSelect | undefined> {
    const [row] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
    return row;
}

afterAll(async () => {
    await db.$client.end();
});

describe("handleAsaasWebhook", () => {
    it("refuses an event without the shared token", async () => {
        const { userId, checkoutId } = await createSubscriber();

        const response = await postEvent(
            { event: "CHECKOUT_PAID", checkout: { id: checkoutId } },
            "wrong-token",
        );

        expect(response.status).toBe(401);
        expect((await readSubscription(userId))?.status).toBe("pending");
    });

    it("asks Asaas to deliver again a payment that matches no subscription yet", async () => {
        const { userId } = await createSubscriber();
        await db
            .update(subscriptions)
            .set({ asaasSubscriptionId: `sub_${randomUUID()}` })
            .where(eq(subscriptions.userId, userId));

        const response = await postEvent({
            event: "PAYMENT_CONFIRMED",
            payment: {
                subscription: `sub_${randomUUID()}`,
                externalReference: userId,
                dueDate: "2099-01-10",
            },
        });

        expect(response.status).toBe(503);
    });

    it("drops a payment of a deleted account instead of failing forever", async () => {
        const response = await postEvent({
            event: "PAYMENT_CONFIRMED",
            payment: {
                subscription: `sub_${randomUUID()}`,
                checkoutSession: `chk_${randomUUID()}`,
                externalReference: randomUUID(),
                dueDate: "2099-01-10",
            },
        });

        expect(response.status).toBe(200);
    });

    it("drops a paid checkout of a deleted account", async () => {
        const response = await postEvent({
            event: "CHECKOUT_PAID",
            checkout: { id: `chk_${randomUUID()}` },
        });

        expect(response.status).toBe(200);
    });

    it("grants the access of a paid checkout that a newer checkout replaced", async () => {
        const { userId } = await createSubscriber();
        const subscriptionId = `sub_${randomUUID()}`;

        await postEvent({
            event: "PAYMENT_CONFIRMED",
            payment: {
                subscription: subscriptionId,
                checkoutSession: `chk_${randomUUID()}`,
                externalReference: userId,
                dueDate: "2099-01-10",
            },
        });

        const row = await readSubscription(userId);
        expect(row?.status).toBe("active");
        expect(row?.asaasSubscriptionId).toBe(subscriptionId);
    });

    it("adds no days when someone who came back pays the new checkout", async () => {
        const { userId, checkoutId } = await createSubscriber();
        const paidUntil = new Date(Date.now() + 10 * 86_400_000);
        await db.update(subscriptions).set({ paidUntil }).where(eq(subscriptions.userId, userId));

        await postEvent({ event: "CHECKOUT_PAID", checkout: { id: checkoutId } });

        const row = await readSubscription(userId);
        expect(row?.status).toBe("active");
        expect(row?.paidUntil?.getTime()).toBe(paidUntil.getTime());
    });

    it("renews again once the subscription of someone who came back is created", async () => {
        const { userId, checkoutId } = await createSubscriber();
        const subscriptionId = `sub_${randomUUID()}`;
        await db
            .update(subscriptions)
            .set({ paidUntil: new Date(Date.now() + 10 * 86_400_000) })
            .where(eq(subscriptions.userId, userId));

        await postEvent({
            event: "SUBSCRIPTION_CREATED",
            subscription: { id: subscriptionId, checkoutSession: checkoutId },
        });

        const row = await readSubscription(userId);
        expect(row).toMatchObject({ status: "active", asaasSubscriptionId: subscriptionId });
    });

    it("leaves a late received payment of a stopped subscription out of the new one", async () => {
        const { userId } = await createSubscriber();

        const response = await postEvent({
            event: "PAYMENT_RECEIVED",
            payment: {
                subscription: `sub_${randomUUID()}`,
                checkoutSession: `chk_${randomUUID()}`,
                externalReference: userId,
                dueDate: "2099-01-10",
            },
        });

        expect(response.status).toBe(200);
        expect(await readSubscription(userId)).toMatchObject({
            status: "pending",
            asaasSubscriptionId: null,
        });
    });

    it("stops the renewal at Asaas when a payment is refunded", async () => {
        const { userId, checkoutId } = await createSubscriber();
        const subscriptionId = `sub_${randomUUID()}`;
        await postEvent({
            event: "SUBSCRIPTION_CREATED",
            subscription: { id: subscriptionId, checkoutSession: checkoutId },
        });

        const response = await postEvent({
            event: "PAYMENT_REFUNDED",
            payment: { subscription: subscriptionId, dueDate: "2099-01-10" },
        });

        expect(response.status).toBe(200);
        expect(vi.mocked(deleteAsaasSubscription)).toHaveBeenCalledWith(subscriptionId);
        expect((await readSubscription(userId))?.status).toBe("canceled");
    });

    it("keeps a refund for a later delivery when Asaas cannot stop the renewal", async () => {
        const { userId, checkoutId } = await createSubscriber();
        const subscriptionId = `sub_${randomUUID()}`;
        await postEvent({
            event: "SUBSCRIPTION_CREATED",
            subscription: { id: subscriptionId, checkoutSession: checkoutId },
        });
        vi.mocked(deleteAsaasSubscription).mockRejectedValueOnce(new Error("Asaas is down"));

        const response = await postEvent({
            event: "PAYMENT_CHARGEBACK_REQUESTED",
            payment: { subscription: subscriptionId, dueDate: "2099-01-10" },
        });

        expect(response.status).toBe(503);
        expect((await readSubscription(userId))?.status).toBe("pending");
    });

    it("records and drops a payment that carries no reference to this app", async () => {
        const event = {
            id: `evt_${randomUUID()}`,
            event: "PAYMENT_CONFIRMED",
            dateCreated: "2099-01-10 12:00:00",
            payment: { subscription: `sub_${randomUUID()}`, dueDate: "2099-01-10" },
        };

        const response = await postEvent(event);

        expect(response.status).toBe(200);
        const [receipt] = await db
            .select()
            .from(asaasWebhookEvents)
            .where(eq(asaasWebhookEvents.id, event.id));
        expect(receipt?.event).toBe("PAYMENT_CONFIRMED");
    });

    it("drops an unmatched payment once it is over an hour old", async () => {
        const { userId } = await createSubscriber();
        await db
            .update(subscriptions)
            .set({ asaasSubscriptionId: `sub_${randomUUID()}` })
            .where(eq(subscriptions.userId, userId));

        const response = await postEvent({
            event: "PAYMENT_CONFIRMED",
            dateCreated: "2000-01-01 12:00:00",
            payment: {
                subscription: `sub_${randomUUID()}`,
                externalReference: userId,
                dueDate: "2099-01-10",
            },
        });

        expect(response.status).toBe(200);
        expect((await readSubscription(userId))?.status).toBe("pending");
    });

    it("gives a month of access once the checkout is paid", async () => {
        const { userId, checkoutId } = await createSubscriber();

        await postEvent({ event: "CHECKOUT_PAID", checkout: { id: checkoutId } });

        const row = await readSubscription(userId);
        expect(row?.status).toBe("active");
        expect(row?.paidUntil?.getTime()).toBeGreaterThan(Date.now() + 27 * 86_400_000);
    });

    it("extends access with each monthly payment of the linked subscription", async () => {
        const { userId, checkoutId } = await createSubscriber();
        const subscriptionId = `sub_${randomUUID()}`;
        await postEvent({
            event: "SUBSCRIPTION_CREATED",
            subscription: { id: subscriptionId, checkoutSession: checkoutId },
        });

        await postEvent({
            event: "PAYMENT_CONFIRMED",
            payment: { subscription: subscriptionId, dueDate: "2099-01-10" },
        });

        const row = await readSubscription(userId);
        expect(row?.asaasSubscriptionId).toBe(subscriptionId);
        expect(row?.paidUntil?.toISOString()).toBe("2099-02-13T00:00:00.000Z");
    });

    it("applies a repeated event only once", async () => {
        const { userId, checkoutId } = await createSubscriber();
        const subscriptionId = `sub_${randomUUID()}`;
        await postEvent({
            event: "SUBSCRIPTION_CREATED",
            subscription: { id: subscriptionId, checkoutSession: checkoutId },
        });
        const overdue = {
            id: `evt_${randomUUID()}`,
            event: "PAYMENT_OVERDUE",
            payment: { subscription: subscriptionId, dueDate: "2099-01-10" },
        };
        await postEvent(overdue);
        await db
            .update(subscriptions)
            .set({ status: "active" })
            .where(eq(subscriptions.userId, userId));

        await postEvent(overdue);

        expect((await readSubscription(userId))?.status).toBe("active");
    });

    it("keeps the paid days when the subscription is deleted", async () => {
        const { userId, checkoutId } = await createSubscriber();
        const subscriptionId = `sub_${randomUUID()}`;
        await postEvent({ event: "CHECKOUT_PAID", checkout: { id: checkoutId } });
        await postEvent({
            event: "SUBSCRIPTION_CREATED",
            subscription: { id: subscriptionId, checkoutSession: checkoutId },
        });

        await postEvent({ event: "SUBSCRIPTION_DELETED", subscription: { id: subscriptionId } });

        const row = await readSubscription(userId);
        expect(row?.status).toBe("canceled");
        expect(row?.paidUntil?.getTime()).toBeGreaterThan(Date.now());
    });
});
