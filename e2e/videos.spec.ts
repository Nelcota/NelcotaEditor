import { readFile } from "node:fs/promises";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

test.beforeEach(async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
});

test("shows a first-time library and opens the new video dialog", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 760 });
    await openPage(page, "/videos");
    const crew = page.getByRole("list", { name: "Etapas do processamento" });
    await expect(crew.getByRole("listitem")).toHaveText([
        /Faísca.*baixa o vídeo/,
        /Tinta.*transcreve a fala/,
        /Brilho.*escolhe os momentos/,
        /Brasa.*faz os cortes/,
    ]);
    expect(await crew.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    await expectNoAccessibilityViolations(page);

    const trigger = page.getByRole("link", { name: "Enviar o primeiro vídeo" });
    await trigger.press("Enter");

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByPlaceholder("Cole o link do YouTube")).toBeFocused();
    await expectNoAccessibilityViolations(page);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
});

test("returns to the main content when the new video dialog has no opener", async ({ page }) => {
    await openPage(page, "/videos?newVideo=true");
    await expect(page.getByPlaceholder("Cole o link do YouTube")).toBeFocused();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Fechar", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("main")).toBeFocused();
});

test("keeps the app layout on the 404 page of a missing video's Studio", async ({ page }) => {
    const response = await page.goto("/videos/0190a6c5-0000-7000-8000-000000000000?tab=studio");

    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle(/Página não encontrada/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Página não encontrada");
    await expect(page.getByRole("navigation").first()).toBeVisible();
    await expectNoAccessibilityViolations(page);
});

async function reviewUpload(page: Page, buffer: Buffer): Promise<Locator> {
    await openPage(page, "/videos");
    await page.getByRole("link", { name: "Enviar o primeiro vídeo" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/escolha no computador/).setInputFiles({
        name: "entrevista.mp4",
        mimeType: "video/mp4",
        buffer,
    });

    for (const step of ["Vídeo", "Cortes", "Idioma"]) {
        await test.step(step, async () => {
            await dialog.getByRole("button", { name: "Continuar" }).click();
        });
    }

    return dialog;
}

test("refuses a renamed file and keeps the video form available for correction", async ({
    page,
}) => {
    const dialog = await reviewUpload(page, Buffer.alloc(2048));
    await dialog.getByRole("button", { name: "Gerar cortes" }).click();
    await expect(dialog.getByRole("alert")).toContainText("Formato não suportado.");
    await expect(page).toHaveURL(/\/videos\?newVideo=true$/u);
    await expect(dialog.getByText("entrevista.mp4", { exact: true }).first()).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await dialog.getByRole("button", { name: "Mudar vídeo" }).click();
    await expect(dialog.getByRole("heading", { name: "Qual vídeo vamos cortar?" })).toBeVisible();
});

test("uploads a file and opens the new video's page", async ({ page }) => {
    const buffer = await readFile("media/viral-formats/contrast-example.mp4");
    const dialog = await reviewUpload(page, buffer);
    await dialog.getByRole("button", { name: "Gerar cortes" }).click();
    await expect(page).toHaveURL(/\/videos\/[0-9a-f-]{36}$/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1, name: "entrevista" })).toBeVisible();
});
