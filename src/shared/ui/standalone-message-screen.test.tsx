// @vitest-environment happy-dom
import {
    RouterProvider,
    createMemoryHistory,
    createRootRoute,
    createRouter,
} from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { AppPanelContext } from "#/shared/ui/app-panel-context";
import { StandaloneMessageScreen } from "#/shared/ui/standalone-message-screen";

async function renderMessage(isInsideAppPanel: boolean): Promise<void> {
    const showMessage = (): ReactNode => (
        <AppPanelContext value={isInsideAppPanel}>
            <StandaloneMessageScreen title="Página não encontrada" description="Não existe." />
        </AppPanelContext>
    );
    const router = createRouter({
        routeTree: createRootRoute({ component: showMessage }),
        history: createMemoryHistory({ initialEntries: ["/"] }),
    });
    await router.load();
    render(<RouterProvider router={router} />);
}

afterEach(() => {
    cleanup();
});

describe("StandaloneMessageScreen", () => {
    it("is the page's main landmark when nothing surrounds it", async () => {
        await renderMessage(false);

        await screen.findByRole("heading", { level: 1 });

        expect(screen.queryAllByRole("main")).toHaveLength(1);
    });

    it("adds no second main landmark inside the app's panel", async () => {
        await renderMessage(true);

        await screen.findByRole("heading", { level: 1 });

        expect(screen.queryAllByRole("main")).toHaveLength(0);
    });
});
