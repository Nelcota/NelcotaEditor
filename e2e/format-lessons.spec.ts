import { expect, test } from "@playwright/test";
import type { Locator } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

const FORMAT_NAMES = [
    "Tela dividida",
    "Ranking",
    "Contraste",
    "Dinâmico gamificado",
    "Legenda Dinâmica",
    "Yap",
] as const;

async function walkThroughSteps(lesson: Locator): Promise<void> {
    for (const step of [1, 2]) {
        await expect(lesson.getByText(`Passo ${step} de 3`)).toBeVisible();
        await lesson.getByRole("button", { name: "Próximo passo" }).click();
    }

    await expect(lesson.getByText("Passo 3 de 3")).toBeVisible();
    await expect(lesson.getByRole("button", { name: "Próximo passo" })).toHaveCount(0);
}

test("walks through the three recording steps of each format", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/formats");
    await page.getByRole("link", { name: "Aulas", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Aulas", level: 1 })).toBeVisible();

    const main = page.getByRole("main");
    const picker = main.getByRole("group", { name: "Formato da aula" });
    await expect(picker.getByRole("radio")).toHaveCount(FORMAT_NAMES.length);
    await expect(picker.getByRole("radio", { name: "Tela dividida" })).toBeChecked();
    for (const name of FORMAT_NAMES) {
        await picker.getByText(name, { exact: true }).click();
        await expect(main.getByRole("article")).toHaveCount(1);
        const lesson = main.getByRole("article", { name, exact: true });
        await expect(lesson.getByLabel(`Exemplo de vídeo no formato ${name}`)).toHaveAttribute(
            "preload",
            "none",
        );
        await expect(lesson.getByRole("link", { name: "Conectar o seu editor" })).toHaveCount(0);
        await walkThroughSteps(lesson);
        await expect(lesson.getByRole("link", { name: "Conectar o seu editor" })).toHaveAttribute(
            "href",
            "/claude",
        );
    }

    await expectNoAccessibilityViolations(page);
});

test("goes back a step and keeps the lesson within a phone screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 780 });
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/lessons");

    const main = page.getByRole("main");
    const picker = main.getByRole("group", { name: "Formato da aula" });
    await picker.getByRole("radio", { name: "Tela dividida" }).press("ArrowRight");
    await expect(picker.getByRole("radio", { name: "Ranking" })).toBeChecked();

    const lesson = main.getByRole("article", { name: "Ranking" });
    await lesson.getByRole("button", { name: "Próximo passo" }).click();
    await expect(lesson.getByText("Passo 2 de 3")).toBeVisible();
    await lesson.getByRole("button", { name: "Voltar" }).click();
    await expect(lesson.getByText("Passo 1 de 3")).toBeVisible();
    await expect(lesson.getByRole("button", { name: "Voltar" })).toHaveCount(0);
    await expect
        .poll(async () => await main.evaluate((node) => node.scrollWidth))
        .toBeLessThanOrEqual(320);
    await expectNoAccessibilityViolations(page);
});
