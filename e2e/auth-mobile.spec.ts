import { expect, test } from "@playwright/test";
import { openPage } from "./support/accounts";

const AUTH_PAGES = [
    { path: "/sign-in", firstField: "Email", submit: "Entrar" },
    { path: "/sign-up", firstField: "Nome", submit: "Criar conta" },
] as const;

for (const { path, firstField, submit } of AUTH_PAGES) {
    test(`keeps ${path} reachable with the mobile keyboard open`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 700 });
        await openPage(page, path);
        await page.getByLabel(firstField, { exact: true }).focus();

        // On iOS, the keyboard shrinks the visual viewport while the layout viewport stays put.
        await page.evaluate(() => {
            const viewport = window.visualViewport;

            if (viewport === null) {
                throw new Error("The test browser needs a visual viewport");
            }

            Object.defineProperty(viewport, "height", { configurable: true, value: 320 });
            viewport.dispatchEvent(new Event("resize"));
        });

        const submitButton = page.getByRole("button", { name: submit, exact: true });
        await expect
            .poll(async () => {
                return await submitButton.evaluate((element) => {
                    const bottom = element.getBoundingClientRect().bottom;
                    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
                    window.scrollTo(0, window.scrollY + bottom - viewportHeight + 16);

                    const bounds = element.getBoundingClientRect();
                    return bounds.top >= 0 && bounds.bottom <= viewportHeight;
                });
            })
            .toBe(true);
    });
}

test("keeps an autofilled field and its focus outline readable in both themes", async ({
    page,
    context,
}) => {
    await openPage(page, "/sign-up");
    const name = page.getByLabel("Nome", { exact: true });
    await name.fill("Ana Teste");
    const session = await context.newCDPSession(page);
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    const { root } = await session.send("DOM.getDocument");
    const { nodeId } = await session.send("DOM.querySelector", {
        nodeId: root.nodeId,
        selector: "#name",
    });
    await session.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["autofill"] });

    for (const isDark of [true, false]) {
        await page.evaluate(
            (dark) => document.documentElement.classList.toggle("dark", dark),
            isDark,
        );
        const foreground = await name.evaluate((element) => {
            return getComputedStyle(element).getPropertyValue("--foreground").trim();
        });
        await expect(name).toHaveCSS("-webkit-text-fill-color", foreground);
        await expect(name).toHaveCSS("caret-color", foreground);
        await expect(name).toHaveCSS("box-shadow", /inset.*inset/);
        await expect(name).toHaveCSS("outline-style", "solid");
    }
});
