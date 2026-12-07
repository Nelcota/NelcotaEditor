import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

test.beforeEach(async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
});

test("opens the clip maker from the empty library and returns focus on close", async ({ page }) => {
    await openPage(page, "/clips");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Meus cortes");
    await expect(page.getByText("Nenhum corte pronto ainda")).toBeVisible();
    await expectNoAccessibilityViolations(page);

    const opener = page.getByRole("button", { name: "Gerar cortes" }).first();
    await opener.click();

    const dialog = page.getByRole("dialog", { name: "Gerar cortes" });
    await expect(dialog.getByLabel("Link do vídeo no YouTube")).toBeFocused();
    await expectNoAccessibilityViolations(page);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
});
