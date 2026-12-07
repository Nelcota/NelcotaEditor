import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { subscriptions } from "#/modules/billing/billing.schema";
import { AsaasRequestError } from "#/modules/billing/model/billing-errors";
import { buildVideoStartLockKey } from "#/modules/video-records/server/video-start-lock.server";
import {
    cancelAsaasCheckout,
    deleteAsaasSubscription,
    findAsaasCheckoutSubscription,
} from "#/modules/billing/server/asaas-client.server";
import { deleteAccountWithSubscription } from "#/modules/billing/server/delete-account-with-subscription.server";
import { cancelSubscription } from "#/modules/billing/server/cancel-subscription.server";

// Asaas is the external system; its adapter is replaced. Runs with bun run test:integration.
vi.mock(import("#/modules/billing/server/asaas-client.server"), async (importOriginal) => ({
    ...(await importOriginal()),
    deleteAsaasSubscription: vi.fn(),
    cancelAsaasCheckout: vi.fn(),
    findAsaasCheckoutSubscription: vi.fn(),
}));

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
    vi.mocked(deleteAsaasSubscription).mockResolvedValue();
    vi.mocked(cancelAsaasCheckout).mockResolvedValue();
    vi.mocked(findAsaasCheckoutSubscription).mockResolvedValue(null);
});

afterAll(async () => {
    await db.$client.end();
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

    it("remembers the Asaas subscription it found behind a paid checkout", async () => {
        const userId = await createPerson();
        const asaasSubscriptionId = `sub_${randomUUID()}`;
        await db.insert(subscriptions).values({
            userId,
            checkoutId: `chk_${randomUUID()}`,
            checkoutExpiresAt: new Date(Date.now() + 3_600_000),
        });
        vi.mocked(cancelAsaasCheckout).mockRejectedValueOnce(
            new AsaasRequestError("cancel checkout", 400),
        );
        vi.mocked(findAsaasCheckoutSubscription).mockResolvedValueOnce(asaasSubscriptionId);

        await cancelSubscription(userId);

        const [row] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
        expect(deleteAsaasSubscription).toHaveBeenCalledWith(asaasSubscriptionId);
        expect(row).toMatchObject({ status: "canceled", asaasSubscriptionId });
    });

    it("waits for a payment that Asaas may not list yet after the checkout expired", async () => {
        const userId = await createPerson();
        await db.insert(subscriptions).values({
            userId,
            checkoutId: `chk_${randomUUID()}`,
            checkoutExpiresAt: new Date(Date.now() - 60_000),
        });
        vi.mocked(cancelAsaasCheckout).mockRejectedValueOnce(
            new AsaasRequestError("cancel checkout", 400),
        );

        await expect(cancelSubscription(userId)).rejects.toThrow("sendo confirmado");
        const [row] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
        expect(row?.status).toBe("pending");
    });

    it("lets no video start while the account is being deleted", async () => {
        const userId = await createPerson();
        await db.insert(subscriptions).values({
            userId,
            checkoutId: `chk_${randomUUID()}`,
            checkoutExpiresAt: new Date(),
            asaasSubscriptionId: `sub_${randomUUID()}`,
            status: "active",
        });
        const lockKey = buildVideoStartLockKey(userId);
        let couldStartVideo: unknown = null;
        vi.mocked(deleteAsaasSubscription).mockImplementationOnce(async () => {
            const result = await db.execute(
                sql`select pg_try_advisory_lock(hashtext(${lockKey})) as acquired`,
            );
            couldStartVideo = result.rows[0]?.acquired;
        });

        await deleteAccountWithSubscription(userId);

        expect(couldStartVideo).toBe(false);
    });

    it("refuses when there is nothing to cancel", async () => {
        const userId = await createPerson();

        await expect(cancelSubscription(userId)).rejects.toThrow("não tem uma assinatura");
    });
});
