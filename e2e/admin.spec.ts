import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { ADMIN_ROLE, USER_ROLE, user } from "#/modules/auth/auth.schema";
import { assertTestDatabase } from "../scripts/test-environment";
import { createTestAccount, signUp, useOwnClientAddress } from "./support/accounts";
import { expectNoAccessibilityViolations } from "./support/accessibility";

test("restricts admin pages and keeps the app on missing accounts and tickets", async ({
    page,
}) => {
    assertTestDatabase();
    const account = createTestAccount();
    await useOwnClientAddress(page);
    await signUp(page, account);
    await page.goto("/admin");
    await expect(page).toHaveURL("/getting-started");

    const database = drizzle({ connection: { connectionString: process.env.DATABASE_URL ?? "" } });
    const testUser = eq(user.email, account.email);
    try {
        await database.update(user).set({ role: ADMIN_ROLE }).where(testUser);
        for (const area of ["users", "support"]) {
            const response = await page.goto(`/admin/${area}/${randomUUID()}`);
            expect(response?.status()).toBe(404);
            await expect(page).toHaveTitle(/Página não encontrada/);
            await expect(page.getByRole("heading", { level: 1 })).toHaveText(
                "Página não encontrada",
            );
            await expect(page.getByRole("navigation").first()).toBeVisible();
            await expectNoAccessibilityViolations(page);
        }
    } finally {
        await database.update(user).set({ role: USER_ROLE }).where(testUser);
        await database.$client.end();
    }
});
