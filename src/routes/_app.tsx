import { createFileRoute, notFound, redirect, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AccountMenuButton } from "#/modules/auth/ui/components/account-menu-button";
import { ImpersonationBanner } from "#/modules/auth/ui/components/impersonation-banner";
import { MascotAnimationScope } from "#/modules/shell/ui/components/mascot-animation-scope";
import { AppLayout } from "#/modules/shell/ui/screens/app-layout";
import { isAccountNavigationActive } from "#/modules/shell/model/nav-sections";
import { appSwitchStatesQueryOptions } from "#/modules/app-switches/model/app-switch-queries";
import { currentUserQueryOptions } from "#/modules/auth/model/current-user-query";
import { preferencesQueryOptions } from "#/modules/preferences/model/preferences-queries";
import { usageQueryOptions } from "#/modules/videos/model/library-queries";
import {
    videoCountsQueryOptions,
    workingVideosQueryOptions,
} from "#/modules/videos/model/video-queries";
import { VideoProgressWatcher } from "#/modules/videos/ui/components/video-progress-watcher";

export const Route = createFileRoute("/_app")({
    beforeLoad: async ({ context, location, params }) => {
        // Both are needed before the page may open, and the switches are public: ask at once.
        const [user, switches] = await Promise.all([
            context.queryClient.fetchQuery(currentUserQueryOptions()),
            context.queryClient.fetchQuery(appSwitchStatesQueryOptions()),
        ]);

        // An unknown address (the catch-all child) is a 404 for everyone, not a sign-in prompt.
        if (user === null && "_splat" in params) {
            throw notFound();
        }

        // The page asked for comes back after signing in; href is relative (path, search, hash).
        if (user === null) {
            throw redirect({ to: "/sign-in", search: { redirect: location.href } });
        }

        // Only the way there: every server function refuses non-admins during maintenance itself.
        if (switches["maintenance-mode"] === true && user.isAdmin === false) {
            throw redirect({ to: "/maintenance" });
        }

        return { user };
    },
    // The sidebar (counts, bell, storage card), the Vídeos list and the Início link box (which sends
    // with the saved preferences) read these; loading it with the page
    // keeps them from opening empty. In every route loader, prefetch never throws (a failure is left
    // to the screen's own error state), and "static" hands back cached data at once: the screen's
    // query refreshes it in the background, so returning to a page never waits on the network.
    loader: async ({ context }): Promise<void> => {
        await Promise.all([
            context.queryClient.prefetchQuery({
                ...videoCountsQueryOptions(),
                staleTime: "static",
            }),
            context.queryClient.prefetchQuery({
                ...workingVideosQueryOptions(),
                staleTime: "static",
            }),
            context.queryClient.prefetchQuery({ ...usageQueryOptions(), staleTime: "static" }),
            context.queryClient.prefetchQuery({
                ...preferencesQueryOptions(),
                staleTime: "static",
            }),
        ]);
    },
    component: AppLayoutRoute,
});

function AppLayoutRoute(): ReactNode {
    const pathname = useLocation({ select: (location) => location.pathname });
    const isAccountActive = isAccountNavigationActive(pathname);

    return (
        <MascotAnimationScope>
            <AppLayout
                accountMenu={<AccountMenuButton isCurrent={isAccountActive} />}
                compactAccountMenu={<AccountMenuButton compact isCurrent={isAccountActive} />}
                impersonationBanner={<ImpersonationBanner />}
                videoProgressWatcher={<VideoProgressWatcher />}
            />
        </MascotAnimationScope>
    );
}
