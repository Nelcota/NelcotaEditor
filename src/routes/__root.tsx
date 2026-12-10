import type { QueryClient } from "@tanstack/react-query";
import { HeadContent, Scripts, createRootRouteWithContext } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
    APP_TITLE,
    SITE_PREVIEW_IMAGE_PATH,
    buildSitePreviewMeta,
} from "#/modules/shell/model/site-preview";
import { THEME_COLOR_META, THEME_HEAD_SCRIPT } from "#/modules/shell/model/theme-head";
import { getSitePreviewImageUrl } from "#/modules/shell/server/site-preview-functions";
import { PageNotFoundScreen } from "#/modules/shell/ui/screens/page-not-found-screen";
import appCss from "#/styles.css?url";

interface RouterContext {
    queryClient: QueryClient;
}

const NOT_FOUND_TITLE = "Página não encontrada · Editor Oculto";
const INTER_LATIN_FONT_PATH = "/fonts/inter-latin.woff2";

interface MatchState {
    status: string;
    /** Set by the router on the route that shows the not-found page for an unknown address. */
    _notFound?: boolean;
}

/** Unknown addresses and missing resources keep the 404 page's own title. */
function pickTitle(matches: Array<MatchState>): string {
    if (matches.some((match) => match.status === "notFound" || match._notFound === true)) {
        return NOT_FOUND_TITLE;
    }

    return APP_TITLE;
}

export const Route = createRootRouteWithContext<RouterContext>()({
    loader: async () => ({ previewImageUrl: await getSitePreviewImageUrl() }),
    // The address never changes while the app runs; without this every navigation asks again.
    staleTime: Number.POSITIVE_INFINITY,
    head: ({ matches, loaderData }) => ({
        meta: [
            { charSet: "utf-8" },
            {
                name: "viewport",
                content: "width=device-width, initial-scale=1, viewport-fit=cover",
            },
            { name: "color-scheme", content: "light" },
            THEME_COLOR_META,
            { title: pickTitle(matches) },
            ...buildSitePreviewMeta(loaderData?.previewImageUrl ?? SITE_PREVIEW_IMAGE_PATH),
        ],
        links: [
            // Every screen sets its text in Inter; fetching it beside the stylesheet avoids a swap.
            {
                rel: "preload",
                href: INTER_LATIN_FONT_PATH,
                as: "font",
                type: "font/woff2",
                crossOrigin: "anonymous",
            },
            { rel: "stylesheet", href: appCss },
            { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        ],
        scripts: [THEME_HEAD_SCRIPT],
    }),
    shellComponent: RootDocument,
    // Unknown addresses land here; the router's built-in "Not Found" text never shows.
    notFoundComponent: PageNotFoundScreen,
});

function RootDocument({ children }: { children: ReactNode }): ReactNode {
    return (
        // The theme script adds the "dark" class before React hydrates; that difference is expected.
        <html lang="pt-BR" suppressHydrationWarning>
            <head>
                <HeadContent />
            </head>
            <body>
                {children}
                <Scripts />
            </body>
        </html>
    );
}
