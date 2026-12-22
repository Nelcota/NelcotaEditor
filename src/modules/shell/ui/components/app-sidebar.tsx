import PanelLeftIcon from "~icons/lucide/panel-left";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ActivityBell } from "#/modules/shell/ui/components/activity-bell";
import { SidebarNav } from "#/modules/shell/ui/components/sidebar-nav";
import { BrandLogo } from "#/shared/ui/brand-logo";
import { Button } from "#/shared/ui/button";
import { HintTooltip } from "#/shared/ui/hint-tooltip";

const HIDE_LABEL = "Recolher a barra lateral";

/**
 * The sidebar on the window frame, in the reference's order: logo, bell and collapse; the
 * sections; then, at the foot, the person. Storage lives in Conta.
 */
interface AppSidebarProps {
    onCollapse: () => void;
    accountMenu: ReactNode;
    hasUnreadReply: boolean;
}

export function AppSidebar({
    onCollapse,
    accountMenu,
    hasUnreadReply,
}: AppSidebarProps): ReactNode {
    return (
        <div className="@container/sidebar flex h-full min-h-0 flex-col gap-2 py-4">
            <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-end gap-1 ps-5 pe-2.5">
                <Link
                    to="/getting-started"
                    aria-label="Editor Oculto, ir para o início"
                    className="me-auto flex min-h-11 min-w-0 max-w-full items-center rounded-xl outline-none transition-[opacity,scale] hover:opacity-85 focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99 @max-2xs/sidebar:basis-full"
                >
                    <BrandLogo className="min-w-0 gap-2.5 text-logo wrap-anywhere whitespace-normal @max-3xs/sidebar:flex-wrap" />
                </Link>
                <ActivityBell />
                <HintTooltip label={HIDE_LABEL}>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={onCollapse}
                        aria-label={HIDE_LABEL}
                        className="text-primary-ink hover:text-primary-ink"
                    >
                        <PanelLeftIcon aria-hidden="true" />
                    </Button>
                </HintTooltip>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-2.5 py-1">
                <SidebarNav hasUnreadReply={hasUnreadReply} />
            </div>
            <div className="shrink-0 px-2.5">{accountMenu}</div>
        </div>
    );
}
