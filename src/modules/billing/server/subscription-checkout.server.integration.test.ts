import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { subscriptions } from "#/modules/billing/billing.schema";
import {
    cancelAsaasCheckout,
    createAsaasCheckout,
    deleteAsaasSubscription,
    findAsaasCheckoutSubscription,
} from "#/modules/billing/server/asaas-client.server";
import { deleteAccountWithSubscription } from "#/modules/billing/server/delete-account-with-subscription.server";
import { cancelSubscription } from "#/modules/billing/server/cancel-subscription.server";
import { startSubscriptionCheckout } from "#/modules/billing/server/start-subscription-checkout.server";

// Asaas is the external system; its adapter is replaced. Runs with bun run test:integration.
vi.mock(import("#/modules/billing/server/asaas-client.server"), async (importOriginal) => ({
    ...(await importOriginal()),
    createAsaasCheckout: vi.fn(),
    deleteAsaasSubscription: vi.fn(),
    cancelAsaasCheckout: vi.fn(),
    findAsaasCheckoutSubscription: vi.fn(),
}));

const CHECKOUT_LINK = "https://sandbox.asaas.com/checkoutSession/show?id=chk_test";

async function createPerson(): Promise<string> {
    const userId = randomUUID();
    await db.insert(user).values({
        id: userId,
        name: "Ana Teste",
        email: `checkout-${userId}@example.com`,
        emailVerified: true,
    });

    return userId;
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createAsaasCheckout).mockResolvedValue({
        id: `chk_${randomUUID()}`,
        link: CHECKOUT_LINK,
    });
    vi.mocked(deleteAsaasSubscription).mockResolvedValue();
    vi.mocked(cancelAsaasCheckout).mockResolvedValue();
    vi.mocked(findAsaasCheckoutSubscription).mockResolvedValue(null);
});

afterAll(async () => {
    await db.$client.end();
});

describe("startSubscriptionCheckout", () => {
    it("charges R$ 49,90 a month and remembers the checkout for the webhook", async () => {
        const userId = await createPerson();

        const link = await startSubscriptionCheckout(userId);

        const [row] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
        expect(link).toBe(CHECKOUT_LINK);
        expect(row?.status).toBe("pending");
        expect(vi.mocked(createAsaasCheckout).mock.lastCall?.[0]).toMatchObject({
            externalReference: userId,
            valueInReais: 49.9,
        });
    });

    it("creates only one payable checkout across simultaneous calls and reuses its link", async () => {
        const userId = await createPerson();
        vi.mocked(createAsaasCheckout).mockImplementationOnce(async () => {
            await setTimeout(80);
            return { id: "chk_test", link: CHECKOUT_LINK };
        });

        const results = await Promise.allSettled([
            startSubscriptionCheckout(userId),
            startSubscriptionCheckout(userId),
        ]);

        expect(results).toContainEqual({ status: "fulfilled", value: CHECKOUT_LINK });
        await expect(startSubscriptionCheckout(userId)).resolves.toBe(CHECKOUT_LINK);
        expect(createAsaasCheckout).toHaveBeenCalledTimes(1);
        await db.delete(user).where(eq(user.id, userId));
    });

    it("preserves a checkout whose payment is confirmed while a replacement is being created", async () => {
        const userId = await createPerson();
        const originalCheckoutId = `chk_${randomUUID()}`;
        const newCheckoutId = `chk_${randomUUID()}`;
        await db.insert(subscriptions).values({
            userId,
            checkoutId: originalCheckoutId,
            checkoutExpiresAt: new Date(0),
        });
        vi.mocked(createAsaasCheckout).mockImplementationOnce(async () => {
            await db
                .update(subscriptions)
                .set({ status: "active" })
                .where(eq(subscriptions.userId, userId));
            return { id: newCheckoutId, link: CHECKOUT_LINK };
        });

        await expect(startSubscriptionCheckout(userId)).rejects.toThrow(
            "Você já tem uma assinatura",
        );
        const [row] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
        expect(row).toMatchObject({ checkoutId: originalCheckoutId, status: "active" });
        expect(cancelAsaasCheckout).toHaveBeenCalledWith(newCheckoutId);
    });

    it("refuses a second checkout while paid days remain", async () => {
        const userId = await createPerson();
        await db.insert(subscriptions).values({
            userId,
            checkoutId: `chk_${randomUUID()}`,
            checkoutExpiresAt: new Date(),
            status: "active",
            paidUntil: new Date(Date.now() + 86_400_000),
        });

        await expect(startSubscriptionCheckout(userId)).rejects.toThrow(
            "Você já tem uma assinatura",
        );
    });
});

describe("cancelSubscription", () => {
    it("stops the charges at Asaas and keeps the paid days", async () => {
        const userId = await createPerson();
        const paidUntil = new Date(Date.now() + 86_400_000);
        const asaasSubscriptionId = `sub_${randomUUID()}`;
        await db.insert(subscriptions).values({
            userId,
            checkoutId: `chk_${randomUUID()}`,
            checkoutExpiresAt: new Date(),
            asaasSubscriptionId,
            status: "active",
            paidUntil,
        });

        await cancelSubscription(userId);

        const [row] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
        expect(deleteAsaasSubscription).toHaveBeenCalledWith(asaasSubscriptionId);
        expect(row?.status).toBe("canceled");
        expect(row?.paidUntil?.getTime()).toBe(paidUntil.getTime());
    });

    it("keeps the account and billing reference until the provider stops renewal", async () => {
        const userId = await createPerson();
        const asaasSubscriptionId = `sub_${randomUUID()}`;
        await db.insert(subscriptions).values({
            userId,
            checkoutId: `chk_${randomUUID()}`,
            checkoutExpiresAt: new Date(),
            asaasSubscriptionId,
            status: "active",
        });
        vi.mocked(deleteAsaasSubscription).mockRejectedValueOnce(new Error("Provider unavailable"));

        await expect(deleteAccountWithSubscription(userId)).rejects.toThrow("Provider unavailable");
        expect(
            await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
        ).toHaveLength(1);
        expect(await db.select().from(user).where(eq(user.id, userId))).toHaveLength(1);

        await expect(deleteAccountWithSubscription(userId)).resolves.toBe(true);
        expect(deleteAsaasSubscription).toHaveBeenLastCalledWith(asaasSubscriptionId);
        expect(await db.select().from(user).where(eq(user.id, userId))).toHaveLength(0);
    });

    it("refuses when there is nothing to cancel", async () => {
        const userId = await createPerson();

        await expect(cancelSubscription(userId)).rejects.toThrow("não tem uma assinatura");
    });
});
