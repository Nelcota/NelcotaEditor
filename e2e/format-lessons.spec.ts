import { expect, test } from "@playwright/test";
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

test("offers one recording lesson for each format on desktop and mobile", async ({ page }) => {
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
        await picker.getByRole("radio", { name, exact: true }).check();
        await expect(main.getByRole("article")).toHaveCount(1);
        const lesson = main.getByRole("article", { name, exact: true });
        await expect(lesson.getByRole("listitem")).toHaveCount(3);
        await expect(lesson.getByLabel(`Exemplo de vídeo no formato ${name}`)).toHaveAttribute(
            "preload",
            "none",
        );
        await expect(lesson.getByRole("link", { name: "Conectar o Claude" })).toHaveAttribute(
            "href",
            "/claude",
        );
    }

    await expectNoAccessibilityViolations(page);

    await page.setViewportSize({ width: 320, height: 780 });
    await openPage(page, "/formats");
    await main.getByRole("link", { name: "Aulas", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Aulas", level: 1 })).toBeVisible();
    const firstFormat = picker.getByRole("radio", { name: "Tela dividida" });
    await firstFormat.press("ArrowRight");
    await expect(picker.getByRole("radio", { name: "Ranking" })).toBeChecked();
    const mobileLesson = main.getByRole("article", { name: "Ranking" });
    await expect(mobileLesson).toBeVisible();
    const video = mobileLesson.getByLabel("Exemplo de vídeo no formato Ranking");
    const action = mobileLesson.getByRole("link", { name: "Conectar o Claude" });
    const [videoBounds, actionBounds] = await Promise.all([
        video.boundingBox(),
        action.boundingBox(),
    ]);
    expect(videoBounds?.width ?? 0).toBeGreaterThan(160);
    expect(videoBounds?.width).toBe(actionBounds?.width);
    expect(videoBounds?.x).toBe(actionBounds?.x);
    await expect
        .poll(async () => await main.evaluate((node) => node.scrollWidth))
        .toBeLessThanOrEqual(320);
});
