import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

test("keeps the six format covers in a grid that fits the content pane", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/formats");

    const gallery = page.getByRole("region", { name: /^Todos os formatos/ });
    const grid = gallery.getByRole("list");
    const covers = gallery.locator("img");
    await expect(covers).toHaveCount(6);
    await expect(grid).toHaveCSS("grid-template-columns", /^\S+(?: \S+){5}$/u);
    await expect(
        gallery.locator('img[src$="dynamic-gamified-example-poster.webp"]').locator(".."),
    ).toHaveCSS("aspect-ratio", "16 / 9");
    await expect(covers.last()).toHaveCSS("object-fit", "contain");
    await expect(covers.last()).toBeInViewport({ ratio: 1 });

    await page.setViewportSize({ width: 320, height: 780 });
    await expect(grid).toHaveCSS("grid-template-columns", /^\S+ \S+$/u);
    await expect
        .poll(
            async () => await grid.evaluate((element) => element.scrollWidth - element.clientWidth),
        )
        .toBe(0);
});

test("offers Claude connection before editing in Ranking or Tela dividida", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/formats");

    const gallery = page.getByRole("region", { name: /^Todos os formatos/ });
    await expect(gallery.getByRole("button").last()).toHaveAccessibleName("Yap");
    await expect(gallery.getByRole("button", { name: "Hacking" })).toHaveCount(0);
    await page.getByRole("button", { name: "Ranking" }).click();

    const ranking = page.getByRole("dialog", { name: "Ranking" });
    await expect(ranking.getByRole("link", { name: "Conectar o Claude" })).toBeVisible();
    await expect(ranking.getByRole("button", { name: "Escolher formato" })).toHaveCount(0);
    await expectNoAccessibilityViolations(page);
    await ranking.getByRole("button", { name: "Voltar" }).click();

    await page.getByRole("button", { name: "Tela dividida", exact: true }).click();
    const splitScreen = page.getByRole("dialog", { name: "Tela dividida" });
    await expect(splitScreen.getByRole("link", { name: "Conectar o Claude" })).toBeVisible();
});

const EXAMPLES: ReadonlyArray<{
    format: string;
    file: string;
    poster?: string;
    frame?: "horizontal";
}> = [
    { format: "Tela dividida", file: "split-screen-example" },
    { format: "Ranking", file: "hacking-example", poster: "ranking-example" },
    { format: "Contraste", file: "contrast-example" },
    { format: "Dinâmico gamificado", file: "dynamic-gamified-example", frame: "horizontal" },
    {
        format: "Legenda Dinâmica",
        file: "dynamic-captions-example",
        poster: "dynamic-captions-gallery",
    },
    { format: "Yap", file: "yap-example" },
];

for (const { format, file, poster, frame } of EXAMPLES) {
    test(`plays the ${format} example with a Portuguese caption track`, async ({
        page,
        request,
    }) => {
        await useOwnClientAddress(page);
        await signUp(page, createTestAccount());
        await openPage(page, "/formats");
        await page.getByRole("button", { name: format, exact: true }).click();

        const dialog = page.getByRole("dialog", { name: format });
        const video = dialog.getByLabel(`Exemplo de vídeo no formato ${format}`);
        const examplePath = `/viral-formats/${file}`;
        const posterPath = `/viral-formats/${poster ?? file}-poster.webp`;
        const captionsPath = `${examplePath}.vtt`;

        if (frame === "horizontal") {
            await expect(video).toHaveCSS("aspect-ratio", "16 / 9");
            await expect(video).toHaveCSS("object-fit", "contain");
        }

        await expect(video).toHaveAttribute("poster", posterPath);
        const posterResponse = await request.get(posterPath);
        await expect(posterResponse).toBeOK();
        await expect(video).toHaveAttribute("src", `${examplePath}.mp4`);
        await expect(video.locator("track")).toHaveAttribute("src", captionsPath);
        const captions = await request.get(captionsPath);
        await expect(captions).toBeOK();
        expect(await captions.text()).toMatch(/^WEBVTT/);
        await expectNoAccessibilityViolations(page);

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
