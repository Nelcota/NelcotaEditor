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

    const lessons = page.getByRole("main").getByRole("article");
    await expect(lessons).toHaveCount(FORMAT_NAMES.length);
    for (const name of FORMAT_NAMES) {
        const lesson = page.getByRole("article", { name, exact: true });
        await expect(lesson.getByRole("listitem")).toHaveCount(3);
    }

    const ranking = page.getByRole("article", { name: "Ranking" });
    await expect(ranking.getByRole("link", { name: "Conectar o Claude" })).toHaveAttribute(
        "href",
        "/claude",
    );
    const dynamicCaptions = page.getByRole("article", { name: "Legenda Dinâmica" });
    await expect(dynamicCaptions.getByRole("button", { name: "Usar formato" })).toBeDisabled();
    await expectNoAccessibilityViolations(page);

    await page.setViewportSize({ width: 320, height: 780 });
    await openPage(page, "/formats");
    await page.getByRole("main").getByRole("link", { name: "Aulas", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Aulas", level: 1 })).toBeVisible();
    await expect
        .poll(async () => await page.getByRole("main").evaluate((node) => node.scrollWidth))
        .toBeLessThanOrEqual(320);
});
