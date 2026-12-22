import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import {
    createTestAccount,
    openPage,
    readEmailedLink,
    signUp,
    useOwnClientAddress,
} from "./support/accounts";

test.beforeEach(async ({ page }) => {
    await useOwnClientAddress(page);
});

test("validates only the blurred field until the first sign-up attempt", async ({ page }) => {
    await openPage(page, "/sign-up");
    const email = page.getByLabel("Email");
    const name = page.getByLabel("Nome");
    const password = page.getByLabel("Senha", { exact: true });
    await email.fill("ana");
    await expect(email).toHaveAttribute("aria-invalid", "false");
    await email.press("Tab");
    await expect(email).toHaveAccessibleDescription("Digite um email válido.");
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveAttribute("aria-invalid", "false");
    await expect(password).toHaveAttribute("aria-invalid", "false");
    await email.fill("ana@example.com");
    await expect(email).toHaveAttribute("aria-invalid", "false");
    await email.press("Enter");
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription("Digite seu nome.");
    await expect(password).toHaveAttribute("aria-invalid", "true");
});

test("submits on the first click when the email field loses focus", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, "/sign-in");
    const email = page.getByLabel("Email");
    await email.fill("ana");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(email).toBeFocused();
    await expect(email).toHaveAccessibleDescription("Digite um email válido.");
    await expect(page.getByLabel("Senha", { exact: true })).toHaveAccessibleDescription(
        "Digite sua senha.",
    );
});

test("focuses and describes empty fields at each account step", async ({ page }) => {
    await signUp(page, createTestAccount());
    await openPage(page, "/account");
    const dialog = page.getByRole("dialog");
    const submit = dialog.locator('button[type="submit"]');
    await page.getByRole("button", { name: "Editar perfil" }).click();
    const name = dialog.getByLabel("Nome", { exact: true });
    await name.clear();
    await submit.click();
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription("Digite seu nome.");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.getByRole("button", { name: "Trocar senha" }).click();
    const current = dialog.getByLabel("Senha atual", { exact: true });
    await submit.click();
    await expect(current).toBeFocused();
    await expect(current).toHaveAccessibleDescription("Digite sua senha atual.");
    await current.fill("senha-de-teste");
    await expect(current).toHaveAttribute("aria-invalid", "false");
    await current.press("Enter");
    const next = dialog.getByLabel("Senha nova", { exact: true });
    await expect(next).toBeVisible();
    await submit.click();
    await expect(next).toBeFocused();
    await expect(next).toHaveAccessibleDescription(/pelo menos 8 caracteres/u);
});

test("creates an account and lands on the getting started page", async ({ page }) => {
    const account = createTestAccount();

    await openPage(page, "/sign-up");
    await expectNoAccessibilityViolations(page);
    await signUp(page, account);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Falta pouco para sua primeira edição",
    );
    await expectNoAccessibilityViolations(page);
});

test("signs in with an existing account", async ({ page, browser }) => {
    const account = createTestAccount();
    await signUp(page, account);
    const freshContext = await browser.newContext();
    const freshPage = await freshContext.newPage();
    await useOwnClientAddress(freshPage);

    await openPage(freshPage, "/sign-in");
    await expectNoAccessibilityViolations(freshPage);
    await freshPage.getByLabel("Email").fill(account.email);
    await freshPage.getByLabel("Senha", { exact: true }).fill(account.password);
    await freshPage.getByRole("button", { name: "Entrar" }).click();

    await expect(freshPage).toHaveURL("/getting-started");
    await freshContext.close();
});

test("resets a forgotten password through the emailed link", async ({ page, browser }) => {
    const account = createTestAccount();
    const newPassword = `nova-${account.password}`;
    await signUp(page, account);
    const freshContext = await browser.newContext();
    const freshPage = await freshContext.newPage();
    await useOwnClientAddress(freshPage);

    await openPage(freshPage, "/sign-in");
    await freshPage.getByRole("link", { name: "Esqueci minha senha" }).click();
    await expectNoAccessibilityViolations(freshPage);
    await freshPage.getByLabel("Email").fill(account.email);
    await freshPage.getByRole("button", { name: "Enviar link" }).click();
    await expect(freshPage.getByRole("status")).toContainText(account.email);

    await openPage(freshPage, await readEmailedLink(account.email, "reset-password"));
    await expectNoAccessibilityViolations(freshPage);
    await freshPage.getByLabel("Nova senha", { exact: true }).fill(newPassword);
    await freshPage.getByRole("button", { name: "Salvar senha" }).click();
    await expect(freshPage.getByRole("status")).toContainText("Senha alterada");
    await freshPage.getByLabel("Email").fill(account.email);
    await freshPage.getByLabel("Senha", { exact: true }).fill(newPassword);
    await freshPage.getByRole("button", { name: "Entrar" }).click();

    await expect(freshPage).toHaveURL("/getting-started");
    await freshContext.close();
});

test("sends a signed-out visitor to sign in", async ({ page }) => {
    await page.goto("/videos");

    await expect(page).toHaveURL(/\/sign-in/);
});

test("returns to the page asked for after signing in", async ({ page, browser }) => {
    const account = createTestAccount();
    await signUp(page, account);
    const freshContext = await browser.newContext();
    const freshPage = await freshContext.newPage();
    await useOwnClientAddress(freshPage);

    await openPage(freshPage, "/videos");
    await expect(freshPage).toHaveURL(/\/sign-in\?redirect=/);
    await freshPage.getByLabel("Email").fill(account.email);
    await freshPage.getByLabel("Senha", { exact: true }).fill(account.password);
    await freshPage.getByRole("button", { name: "Entrar" }).click();

    await expect(freshPage).toHaveURL("/videos");
    await freshContext.close();
});
