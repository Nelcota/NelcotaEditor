import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

test.beforeEach(async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
});

test("sends a clip request once and keeps its link after an error", async ({ page }) => {
    await openPage(page, "/clips");
    await page.getByRole("button", { name: "Gerar cortes" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Gerar cortes" });
    const field = dialog.getByLabel("Link do vídeo no YouTube");
    await field.fill("incompleto");
    await expect(field).toHaveAttribute("aria-invalid", "false");
    await field.press("Tab");
    await expect(field).toHaveAttribute("aria-invalid", "true");
    const link = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    let attempts = 0;
    await page.route("**/_serverFn/**", async (route) => {
        const request = route.request();
        if (request.method() === "POST" && request.postData()?.includes(link) === true) {
            attempts += 1;
        }

        await route.fulfill({ status: 502, contentType: "text/html", body: "Bad Gateway" });
    });
    await field.fill(link);
    await expect(field).toHaveAttribute("aria-invalid", "false");
    await dialog.locator("form").evaluate((form) => {
        if (form instanceof HTMLFormElement === false) {
            throw new Error("Missing clip form");
        }

        form.requestSubmit();
        form.requestSubmit();
    });
    await expect(field).toHaveAccessibleDescription(/Não foi possível adicionar o vídeo/u);
    await expect(field).toHaveValue(link);
    await expect(field).toBeEditable();
    expect(attempts).toBe(1);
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
