import PanelLeftIcon from "~icons/lucide/panel-left";
import { Link, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ActivityBell } from "#/modules/shell/ui/components/activity-bell";
import {
    SECTION_LINK_ACTIVE_OPTIONS,
    SUPPORT_SECTION,
    WORK_NAV_SECTIONS,
    getSectionAriaCurrent,
    getSectionState,
} from "#/modules/shell/model/nav-sections";
import type { NavSection } from "#/modules/shell/model/nav-sections";
import { BrandMark } from "#/shared/ui/brand-logo";
import { Button } from "#/shared/ui/button";
import { HintTooltip } from "#/shared/ui/hint-tooltip";

const SHOW_LABEL = "Abrir a barra lateral";
const RAIL_ITEM_CLASS =
    "grid size-11 place-items-center rounded-xl text-muted-foreground outline-none transition-[background-color,scale] hover:bg-foreground/5 focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-[0.99] aria-[current=page]:bg-primary/12 aria-[current=page]:text-primary-ink data-[parent=true]:bg-primary/12 data-[parent=true]:text-primary-ink [&>svg]:size-5";

function RailLink({ section, pathname }: { section: NavSection; pathname: string }): ReactNode {
    const state = getSectionState(section, pathname);
    const Icon = section.icon;

    return (
        <HintTooltip label={section.label}>
            <Link
                to={section.path}
                activeOptions={SECTION_LINK_ACTIVE_OPTIONS}
                aria-label={section.label}
                aria-current={getSectionAriaCurrent(state)}
                data-parent={state === "parent"}
                className={RAIL_ITEM_CLASS}
            >
                <Icon aria-hidden="true" />
            </Link>
        </HintTooltip>
    );
}

/** The collapsed sidebar (the reference's icon rail): the same sections as icons, with their names on hover. */
interface SectionRailProps {
    onExpand: () => void;
    accountMenu: ReactNode;
}

export function SectionRail({ onExpand, accountMenu }: SectionRailProps): ReactNode {
    const pathname = useLocation({ select: (location) => location.pathname });

    return (
        <div className="flex h-full min-h-0 flex-col gap-3 pt-5 pb-4">
            <div className="grid shrink-0 justify-items-center gap-1">
                <BrandMark className="mb-2 h-5" isAnimated />
                <ActivityBell />
                <HintTooltip label={SHOW_LABEL}>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={onExpand}
                        aria-label={SHOW_LABEL}
                        className="text-primary-ink hover:text-primary-ink"
                    >
                        <PanelLeftIcon aria-hidden="true" />
                    </Button>
                </HintTooltip>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
                <nav
                    aria-label="Seções"
                    className="flex min-h-full flex-col justify-between gap-4 py-1"
                >
                    <div className="grid justify-items-center gap-1">
                        {WORK_NAV_SECTIONS.map((section) => (
                            <RailLink key={section.path} section={section} pathname={pathname} />
                        ))}
                    </div>
                    <div className="grid justify-items-center gap-1">
                        <RailLink section={SUPPORT_SECTION} pathname={pathname} />
                    </div>
                </nav>
            </div>
            <div className="grid shrink-0 justify-items-center">{accountMenu}</div>
        </div>
    );
}
