import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

const TEST_PRODUCT_ID = vi.hoisted(() => {
    // A product of its own, so the grant never reaches the accounts other test files check.
    const productId = "granted-existing-accounts-test-product";
    process.env.HUBLA_PRODUCT_ID = productId;
    process.env.HUBLA_WEBHOOK_TOKEN = "test-hubla-webhook-token";
    return productId;
});

import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { hublaPurchases } from "#/modules/billing/billing.schema";
import { hasEditorAccess } from "#/modules/billing/server/editor-access.server";
import { grantPurchaseToExistingAccounts } from "#/modules/billing/server/grant-existing-accounts.server";

const createdUserIds: string[] = [];

async function createAccount(emailVerified = true): Promise<string> {
    const userId = randomUUID();
    const email = `granted-${userId}@example.com`;
    await db.insert(user).values({ id: userId, email, name: "Ana Teste", emailVerified });
    createdUserIds.push(userId);
    return userId;
}

afterAll(async () => {
    await db.delete(user).where(inArray(user.id, createdUserIds));
    await db.delete(hublaPurchases).where(eq(hublaPurchases.productId, TEST_PRODUCT_ID));
});

describe("grantPurchaseToExistingAccounts", () => {
    it("gives an existing account editor access as if it had bought it", async () => {
        const userId = await createAccount();

        await grantPurchaseToExistingAccounts();

        expect(await hasEditorAccess(userId)).toBe(true);
    });

    it("leaves accounts created after the grant without access", async () => {
        await grantPurchaseToExistingAccounts();
        const userId = await createAccount();

        expect(await hasEditorAccess(userId)).toBe(false);
    });

    it("grants nothing twice when run again", async () => {
        await createAccount();
        await grantPurchaseToExistingAccounts();

        expect(await grantPurchaseToExistingAccounts()).toBe(0);
    });

    it("gives access to an unverified account once its email is verified", async () => {
        const userId = await createAccount(false);
        await grantPurchaseToExistingAccounts();

        await db
            .update(user)
            .set({ emailVerified: true })
            .where(inArray(user.id, [userId]));

        expect(await hasEditorAccess(userId)).toBe(true);
    });
});
