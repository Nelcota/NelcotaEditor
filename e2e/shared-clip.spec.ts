import { randomBytes, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

const CLIP_TITLE = "Corte panorâmico";
const SHARE_TOKEN_BYTES = 24;

interface SharedClipFixture {
    videoId: string;
    sharePath: string;
}

async function seedSharedClip(email: string, hasOriginal = false): Promise<SharedClipFixture> {
    const databaseUrl = process.env.DATABASE_URL ?? "";

    if (new URL(databaseUrl).pathname !== "/nelcota_test") {
        throw new Error("Shared clip fixtures must use the test database");
    }

    const videoId = randomUUID();
    const shareToken = randomBytes(SHARE_TOKEN_BYTES).toString("base64url");
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();

    try {
        const result = await client.query(
            `with source_video as (
                insert into videos (id, user_id, title, source, requested_clip_count, status, progress_percent)
                select $1, id, 'Entrevista', 'upload', 1, 'done', 100 from "user" where email = $2
                returning id
            )
            insert into clips (video_id, position, title, reason, start_seconds, end_seconds, score,
                               status, output_path, aspect_ratio, share_token)
            select id, 1, $3, 'Test reason', 0, 30, 80, 'done', $4, 'horizontal', $5 from source_video`,
            [videoId, email, CLIP_TITLE, `videos/${videoId}/clips/shared.mp4`, shareToken],
        );

        if (result.rowCount !== 1) {
            throw new Error("Could not create a shared clip for the test account");
        }

        if (hasOriginal === true) {
            const words = [{ text: "Entrevista".repeat(12), startSeconds: 0, endSeconds: 1 }];
            await client.query(
                `with original as (
                    update videos set source_path = $2, duration_seconds = 30 where id = $1 returning id
                )
                insert into transcripts (video_id, language, words) select id, 'pt', $3 from original`,
                [videoId, `videos/${videoId}/source.mp4`, JSON.stringify(words)],
            );
        }

        return { videoId, sharePath: `/c/${shareToken}` };
    } finally {
        await client.end();
    }
}

test("returns to the video menu button after dismissing the title field", async ({ page }) => {
    const account = createTestAccount();
    await useOwnClientAddress(page);
    await signUp(page, account);
    await seedSharedClip(account.email);
    await openPage(page, "/videos");

    const trigger = page.getByRole("button", { name: "Ações para Entrevista" });
    await trigger.press("Enter");
    await page.getByRole("menuitem", { name: "Renomear" }).press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("textbox", { name: "Título" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
});

test("toggles the selected clip details with Enter and Space", async ({ page }) => {
    const account = createTestAccount();
    await useOwnClientAddress(page);
    await signUp(page, account);
    const { videoId } = await seedSharedClip(account.email);
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, `/videos/${videoId}`);

    const toggle = page
        .getByRole("list", { name: "Cortes, pela nota do Brilho" })
        .getByRole("button", { name: CLIP_TITLE });
    const action = page.getByRole("button", { name: "Copiar link" });
    await expect(action).toBeVisible();
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(action).toBeHidden();
    await expect(toggle).toBeFocused();
    await page.keyboard.press("Space");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(action).toBeVisible();
});

test("copies a public clip link on a reload and respects its aspect ratio and revocation", async ({
    page,
    browser,
}) => {
    const account = createTestAccount();
    await useOwnClientAddress(page);
    await signUp(page, account);
    const { videoId, sharePath } = await seedSharedClip(account.email);
    const origin = new URL(page.url()).origin;
    const shareUrl = new URL(sharePath, origin).href;
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin });

    const ownerResponse = await page.goto(`/videos/${videoId}?tab=clips`, {
        waitUntil: "networkidle",
    });
    expect(ownerResponse?.status()).toBe(200);
    expect(await ownerResponse?.text()).toContain("Copiar link");
    await page.getByRole("button", { name: "Copiar link" }).click();
    await expect(page.getByRole("button", { name: "Copiado" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shareUrl);

    const visitor = await browser.newContext();

    try {
        const publicPage = await visitor.newPage();
        const publicResponse = await publicPage.goto(shareUrl);
        expect(publicResponse?.status()).toBe(200);
        await expect(publicPage.getByRole("heading", { name: CLIP_TITLE })).toBeVisible();
        await expect(publicPage.locator('meta[name="robots"]')).toHaveAttribute(
            "content",
            "noindex",
        );
        const player = publicPage.getByRole("region", { name: `Corte: ${CLIP_TITLE}` });
        await expect(player).toHaveCSS("aspect-ratio", "16 / 9");

        await page.getByRole("button", { name: "Desativar link" }).click();
        await expect(page.getByRole("button", { name: "Criar link" })).toBeVisible();
        const revoked = await publicPage.reload();
        expect(revoked?.status()).toBe(404);
    } finally {
        await visitor.close();
    }
});

test("keeps playback and transcript controls inside the phone at double text size", async ({
    page,
}) => {
    const account = createTestAccount();
    await useOwnClientAddress(page);
    await signUp(page, account);
    const { videoId } = await seedSharedClip(account.email, true);
    await page.route(`**/api/videos/${videoId}/source`, (route) =>
        route.fulfill({
            path: "media/viral-formats/contrast-example.mp4",
            contentType: "video/mp4",
        }),
    );
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`/videos/${videoId}?tab=original`, { waitUntil: "domcontentloaded" });
    await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
    });
    const original = page.getByRole("region", { name: "Vídeo original", exact: true });
    await expect
        .poll(
            async () =>
                await original
                    .locator("video")
                    .evaluate((video: HTMLVideoElement) => video.readyState),
        )
        .toBeGreaterThan(0);
    await expect(original.getByRole("button", { name: /Tela cheia/ })).toBeVisible();
    await expect(original.getByRole("button", { name: "Copiar transcrição" })).toBeVisible();
    await expect
        .poll(
            async () =>
                await original.evaluate((section) => section.scrollWidth - section.clientWidth),
        )
        .toBeLessThanOrEqual(1);
});

test("keeps trim and style controls available when Studio text doubles", async ({ page }) => {
    const account = createTestAccount();
    await useOwnClientAddress(page);
    await signUp(page, account);
    const { videoId } = await seedSharedClip(account.email);
    await page.setViewportSize({ width: 1280, height: 800 });
    await openPage(page, `/videos/${videoId}?tab=studio`);
    const trim = page.getByRole("tab", { name: "Trecho" });
    const style = page.getByRole("tab", { name: "Estilo" });
    await expect(style).toBeVisible();
    await expect(trim).toHaveCount(0);
    const switcher = page.getByRole("combobox", { name: /Trocar de corte/ });
    await switcher.press("Enter");
    await expect(page.getByRole("option").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(switcher).toBeFocused();
    await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
    });
    await expect(trim).toBeVisible();
    await page.setViewportSize({ width: 320, height: 800 });
    await style.click();
    const presets = page.getByRole("group", { name: "Estilos prontos" });
    await expect(presets).toBeVisible();
    await expect
        .poll(
            async () =>
                await presets.evaluate((element) => element.scrollWidth - element.clientWidth),
        )
        .toBeLessThanOrEqual(1);
    await trim.click();
    await expect(trim).toHaveAttribute("aria-selected", "true");
    await page.evaluate(() => {
        document.documentElement.style.removeProperty("font-size");
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.getByRole("tab", { name: "Legendas" })).toHaveAttribute(
        "aria-selected",
        "true",
    );
});
