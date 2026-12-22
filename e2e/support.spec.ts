import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

test("starts a conversation about an area and reads it back", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/support");
    await expect(page.getByText("Nenhuma conversa ainda.")).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await page.getByRole("link", { name: "Nova conversa" }).click();
    await page.getByRole("main").getByRole("link", { name: "Cortes", exact: true }).click();
    await expect(page.getByText("Área: Cortes")).toBeVisible();
    await page.getByLabel("Assunto").fill("O vídeo travou em Baixando");
    await page.getByLabel("Mensagem").fill("Colei o link e ficou parado.");
    await expectNoAccessibilityViolations(page);
    await page.getByRole("button", { name: "Iniciar conversa" }).click();

    await expect(
        page.getByRole("heading", { level: 2, name: "O vídeo travou em Baixando" }),
    ).toBeVisible();
    await expect(
        page
            .getByRole("navigation", { name: "Suas conversas" })
            .getByRole("link", { name: /O vídeo travou em Baixando/ }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByText("Colei o link e ficou parado.", { exact: true })).toBeVisible();
    await expect(page.getByText("Aguardando suporte")).toBeVisible();
    await expectNoAccessibilityViolations(page);
});

test("keeps the reply after a failed request and accepts a single retry", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    await openPage(page, "/support/new?topic=clips");
    await page.getByLabel("Assunto").fill("Preciso de ajuda");
    await page.getByLabel("Mensagem").fill("Como faço um corte?");
    await page.getByLabel("Assunto").press("Enter");
    const reply = page.getByLabel("Responder", { exact: true });
    const draft = "Consegui enviar o vídeo.";
    await reply.fill(draft);

    const requests = "**/_serverFn/**";
    let attempts = 0;
    await page.route(requests, async (route) => {
        const request = route.request();
        if (request.method() !== "POST" || request.postData()?.includes(draft) !== true) {
            await route.continue();
            return;
        }

        attempts += 1;
        await route.fulfill({ status: 500, json: { message: "internal error" } });
    });

    const form = page.locator("form").filter({ has: reply });
    await form.evaluate((element) => {
        if (element instanceof HTMLFormElement === false) {
            throw new Error("Missing reply form");
        }

        element.requestSubmit();
        element.requestSubmit();
    });
    await expect(form.getByRole("alert")).toContainText("Não foi possível enviar a resposta");
    await expect(reply).toHaveValue(draft);
    await expect(reply).toBeEditable();
    expect(attempts).toBe(1);

    await page.unroute(requests);
    await form.getByRole("button", { name: "Responder" }).click();
    await expect(page.getByText(draft, { exact: true })).toBeVisible();
    await expect(reply).toHaveValue("");
    await expect(form.getByRole("alert")).toHaveCount(0);
});

test("reaches the contact form from sign-in without an account", async ({ page }) => {
    await useOwnClientAddress(page);
    await openPage(page, "/sign-in");

    await page.getByRole("link", { name: "Fale com o suporte" }).click();
    await page.getByLabel("Seu email").fill("visitante@example.com");
    await page.getByLabel("Mensagem").fill("Não recebi o email de confirmação.");
    await page.getByRole("button", { name: "Enviar mensagem" }).click();

    await expect(page.getByText("Mensagem enviada. Respondemos no email informado.")).toBeVisible();
    await expectNoAccessibilityViolations(page);
});

test("returns an accessible 404 inside the app for a missing support conversation", async ({
    page,
}) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    const response = await page.goto("/support/0190a6c5-0000-7000-8000-000000000000");
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle(/Página não encontrada/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Página não encontrada");
    await expect(page.getByRole("navigation").first()).toBeVisible();
    await expectNoAccessibilityViolations(page);
});
