// @vitest-environment happy-dom
import {
    RouterProvider,
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_ONLY_MESSAGE, SESSION_EXPIRED_MESSAGE } from "#/shared/errors/classify-route-error";
import { RouteErrorScreen } from "#/shared/ui/route-error-screen";

async function renderErrorAt(url: string, error: Error): Promise<void> {
    const showError = (): ReactNode => <RouteErrorScreen error={error} reset={() => {}} />;
    const rootRoute = createRootRoute({ component: showError });
    const anyPageRoute = createRoute({ getParentRoute: () => rootRoute, path: "$" });
    const router = createRouter({
        routeTree: rootRoute.addChildren([anyPageRoute]),
        history: createMemoryHistory({ initialEntries: [url] }),
    });
    await router.load();
    render(
        <QueryClientProvider client={new QueryClient()}>
            <RouterProvider router={router} />
        </QueryClientProvider>,
    );
}

// happy-dom has no reportError; the browser hands it to the error tracker.
beforeEach(() => {
    vi.stubGlobal("reportError", vi.fn());
});

afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
});

describe("RouteErrorScreen", () => {
    it("offers to sign in again and come back after the session expired", async () => {
        await renderErrorAt("/videos/abc?tab=clips", new Error(SESSION_EXPIRED_MESSAGE));

        const link = await screen.findByRole("link", { name: "Entrar de novo" });

        const target = new URL(link.getAttribute("href") ?? "", "http://app.test");
        expect(target.pathname).toBe("/sign-in");
        expect(target.searchParams.get("redirect")).toBe("/videos/abc?tab=clips");
    });

    it("tells a person without permission that the page is not theirs", async () => {
        await renderErrorAt("/admin", new Error(ADMIN_ONLY_MESSAGE));

        const heading = await screen.findByRole("heading", { level: 1 });

        expect(heading.textContent).toBe("Sem acesso a esta página");
    });

    it("never shows the message of an unexpected error", async () => {
        await renderErrorAt("/videos", new Error("relation videos does not exist"));

        await screen.findByRole("button", { name: "Tentar de novo" });

        expect(screen.queryByText(/relation videos/)).toBeNull();
    });

    it("moves focus to the heading so screen readers announce the error", async () => {
        await renderErrorAt("/videos", new Error("relation videos does not exist"));

        const heading = await screen.findByRole("heading", { level: 1 });

        expect(document.activeElement).toBe(heading);
    });
});
