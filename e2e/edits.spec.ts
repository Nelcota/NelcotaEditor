import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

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
