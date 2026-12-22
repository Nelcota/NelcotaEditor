import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

const SCREEN_WIDTHS = [320, 375, 768, 1280];
const PHONE_WIDTH = 320;
const SCREEN_HEIGHT = 800;
const ROUNDING_TOLERANCE = 1;

async function enlargeText(page: Page): Promise<void> {
    await page.evaluate(async () => {
        document.documentElement.style.fontSize = "200%";
        await document.fonts.ready;
    });
}

async function expectContentToFit(page: Page): Promise<void> {
    const main = page.getByRole("main");
    await expect(main).toBeVisible();
    await expect
        .poll(async () => {
            return await main.evaluate((element) => {
                const root = document.documentElement;
                return Math.max(
                    root.scrollWidth - root.clientWidth,
                    element.scrollWidth - element.clientWidth,
                );
            });
        })
        .toBeLessThanOrEqual(ROUNDING_TOLERANCE);
}

for (const path of [
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/contact",
    "/reset-password?token=sample",
]) {
    test(`fits enlarged form controls on ${path}`, async ({ page }) => {
        await page.setViewportSize({ width: PHONE_WIDTH, height: SCREEN_HEIGHT });
        await openPage(page, path);
        await enlargeText(page);
        const submit = page.locator('form button[type="submit"]');
        await expect(submit).toBeVisible();
        for (const width of SCREEN_WIDTHS) {
            await page.setViewportSize({ width, height: SCREEN_HEIGHT });
            await expectContentToFit(page);
        }
    });
}

test("keeps password entry usable when the covers fail to load", async ({ page }) => {
    await page.setViewportSize({ width: PHONE_WIDTH, height: SCREEN_HEIGHT });
    await page.route("**/viral-formats/*.webp", (route) => route.abort());
    await openPage(page, "/sign-in");
    await enlargeText(page);
    await expect(page.locator('main img[src*="viral-formats"]')).toHaveCount(0);
    const password = page.getByLabel("Senha", { exact: true });
    await password.fill("example-password");
    await page.getByRole("button", { name: "Mostrar senha" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Esconder senha" }).click();
    await expect(password).toHaveAttribute("type", "password");
    await expectContentToFit(page);
});

test("keeps account preferences and editor pages within a narrow panel", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await page.setViewportSize({ width: PHONE_WIDTH, height: SCREEN_HEIGHT });
    for (const path of ["/account", "/formats", "/lessons", "/support", "/claude"]) {
        await openPage(page, path);
        await enlargeText(page);
        await expectContentToFit(page);
    }
});

test("keeps the profile form scrollable and returns focus to its trigger", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await page.setViewportSize({ width: PHONE_WIDTH, height: SCREEN_HEIGHT });
    await openPage(page, "/account");
    await enlargeText(page);
    const trigger = page.getByRole("button", { name: "Editar perfil" });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect
        .poll(
            async () =>
                await dialog.evaluate((element) => element.scrollWidth - element.clientWidth),
        )
        .toBeLessThanOrEqual(ROUNDING_TOLERANCE);
    const field = dialog.getByLabel("Nome", { exact: true });
    await field.focus();
    await expect(field).toBeInViewport();
    const save = dialog.getByRole("button", { name: "Salvar nome" });
    await save.scrollIntoViewIfNeeded();
    await expect(save).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();
});
