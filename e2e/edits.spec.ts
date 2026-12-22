import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

test("keeps the library available while support notifications recover", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    const requests = "**/_serverFn/**";
    await page.route(requests, (route) =>
        route.fulfill({ status: 500, json: { error: "Unavailable" } }),
    );
    await page.goto("/edits");

    const notice = page.getByRole("alert").filter({ hasText: "respostas do suporte" });
    await expect(notice).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Minhas edições" })).toBeVisible();
    await page.unroute(requests);
    const [response] = await Promise.all([
        page.waitForResponse(requests),
        page.getByRole("button", { name: "Tentar de novo", exact: true }).click(),
    ]);
    expect(response.ok()).toBe(true);
    await expect(notice).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Ver os formatos" })).toBeVisible();
});

test("points a person with no batches to the formats", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/edits");

    await expect(page.getByRole("heading", { level: 1, name: "Minhas edições" })).toBeVisible();
    await expect(page.getByText("Você ainda não editou nenhum vídeo")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver os formatos" })).toHaveAttribute(
        "href",
        "/formats",
    );
    await expectNoAccessibilityViolations(page);
});

test("keeps the signed-in layout and a 404 for missing and malformed edit links", async ({
    page,
}) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());

    for (const id of ["not-a-batch", "0190a6c5-0000-7000-8000-000000000000"]) {
        const response = await page.goto(`/edits/${id}`);
        expect(response?.status()).toBe(404);
        await expect(page).toHaveTitle(/Página não encontrada/);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Página não encontrada");
        await expect(page.getByRole("navigation").first()).toBeVisible();
    }

    await expectNoAccessibilityViolations(page);
});
