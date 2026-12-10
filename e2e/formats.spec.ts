import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

async function showFormat(page: Page, format: string): Promise<void> {
    await page
        .getByRole("navigation", { name: "Formatos" })
        .getByRole("link", { name: format, exact: true })
        .click();
}

test("keeps the six format covers in a strip that fits the content pane", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/formats");

    const strip = page.getByRole("navigation", { name: "Formatos" });
    const list = strip.getByRole("list");
    const covers = strip.locator("img");
    await expect(covers).toHaveCount(6);
    await expect(list).toHaveCSS("grid-template-columns", /^\S+(?: \S+){5}$/u);
    await expect(
        strip.locator('img[src$="dynamic-gamified-example-poster-small.webp"]').locator(".."),
    ).toHaveCSS("aspect-ratio", "9 / 16");
    await expect(covers.last()).toHaveCSS("object-fit", "contain");

    await page.setViewportSize({ width: 320, height: 780 });
    await expect(list).toHaveCSS("grid-template-columns", /^\S+ \S+ \S+$/u);
    await expect
        .poll(
            async () =>
                await page.evaluate(
                    () =>
                        document.documentElement.scrollWidth - document.documentElement.clientWidth,
                ),
        )
        .toBe(0);
});

test("offers Claude connection before editing in Ranking or Tela dividida", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/formats");

    const strip = page.getByRole("navigation", { name: "Formatos" });
    await expect(strip.getByRole("link").last()).toHaveAccessibleName("Yap");
    await expect(strip.getByRole("link", { name: "Hacking" })).toHaveCount(0);
    await showFormat(page, "Ranking");

    const ranking = page.getByRole("region", { name: "Ranking" });
    await expect(page).toHaveURL(/format=ranking/u);
    await expect(ranking.getByRole("link", { name: "Conectar o seu editor" })).toBeVisible();
    await expect(ranking.getByRole("button", { name: "Usar este formato" })).toHaveCount(0);
    await expectNoAccessibilityViolations(page);

    await showFormat(page, "Tela dividida");
    const splitScreen = page.getByRole("region", { name: "Tela dividida" });
    await expect(splitScreen.getByRole("link", { name: "Conectar o seu editor" })).toBeVisible();
});

test("brings the chosen format into view when its cover is below the fold", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 600 });
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/formats");

    await showFormat(page, "Contraste");

    const showcase = page.getByRole("region", { name: "Contraste" });
    await expect(showcase.getByLabel("Exemplo de vídeo no formato Contraste")).toBeInViewport();
});

const EXAMPLES: ReadonlyArray<{ format: string; file: string; poster?: string }> = [
    { format: "Tela dividida", file: "split-screen-example" },
    { format: "Ranking", file: "hacking-example", poster: "ranking-example" },
    { format: "Contraste", file: "contrast-example" },
    { format: "Dinâmico gamificado", file: "dynamic-gamified-example" },
    {
        format: "Legenda Dinâmica",
        file: "dynamic-captions-example",
        poster: "dynamic-captions-gallery",
    },
    { format: "Yap", file: "yap-example" },
];

for (const { format, file, poster } of EXAMPLES) {
    test(`plays the ${format} example with a Portuguese caption track`, async ({
        page,
        request,
    }) => {
        await useOwnClientAddress(page);
        await signUp(page, createTestAccount());
        await openPage(page, "/formats");
        await showFormat(page, format);

        const showcase = page.getByRole("region", { name: format });
        const video = showcase.getByLabel(`Exemplo de vídeo no formato ${format}`);
        const examplePath = `/viral-formats/${file}`;
        const posterPath = `/viral-formats/${poster ?? file}-poster.webp`;
        const captionsPath = `${examplePath}.vtt`;

        await expect(video).toHaveAttribute("poster", posterPath);
        const posterResponse = await request.get(posterPath);
        await expect(posterResponse).toBeOK();
        await expect(video).toHaveAttribute("src", `/api${examplePath}`);
        await expect(video.locator("track")).toHaveAttribute("src", captionsPath);
        const captions = await request.get(captionsPath);
        await expect(captions).toBeOK();
        expect(await captions.text()).toMatch(/^WEBVTT/);
        await expectNoAccessibilityViolations(page);

        await expect
            .poll(
                async () =>
                    await video.evaluate((element: HTMLVideoElement): boolean => element.paused),
            )
            .toBe(true);
        await video.evaluate(
            async (element: HTMLVideoElement): Promise<void> => await element.play(),
        );
        await expect
            .poll(
                async () =>
                    await video.evaluate(
                        (element: HTMLVideoElement): number => element.currentTime,
                    ),
            )
            .toBeGreaterThan(0);
    });
}
