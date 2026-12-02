import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { useId } from "react";
import type { ReactNode } from "react";
import {
    GETTING_STARTED_SECTION,
    SECTION_LINK_ACTIVE_OPTIONS,
    SUPPORT_SECTION,
    WORK_NAV_GROUPS,
    getSectionAriaCurrent,
    getSectionState,
} from "#/modules/shell/model/nav-sections";
import type { NavGroup, NavSection } from "#/modules/shell/model/nav-sections";
import { SIDEBAR_ITEM_CLASS } from "#/modules/shell/ui/components/sidebar-item-class";
import { supportReplyQueryOptions } from "#/modules/support/model/support-queries";

interface SectionLinkProps {
    section: NavSection;
    pathname: string;
    trailing?: ReactNode;
}

function SectionLink({ section, pathname, trailing }: SectionLinkProps): ReactNode {
    const state = getSectionState(section, pathname);
    const Icon = section.icon;

    return (
        <li>
            <Link
                to={section.path}
                activeOptions={SECTION_LINK_ACTIVE_OPTIONS}
                aria-current={getSectionAriaCurrent(state)}
                data-parent={state === "parent"}
                className={SIDEBAR_ITEM_CLASS}
            >
                <Icon aria-hidden="true" />
                <span className="flex-1 truncate">{section.label}</span>
                {trailing}
            </Link>
        </li>
    );
}

function SupportLink({ pathname }: { pathname: string }): ReactNode {
    const { data: hasUnreadReply } = useQuery(supportReplyQueryOptions());

    return (
        <SectionLink
            section={SUPPORT_SECTION}
            pathname={pathname}
            trailing={
                hasUnreadReply === true && (
                    <span className="size-2 shrink-0 rounded-full bg-primary">
                        <span className="sr-only">Resposta nova</span>
                    </span>
                )
            }
        />
    );
}

function SidebarGroup({ group, pathname }: { group: NavGroup; pathname: string }): ReactNode {
    const headingId = useId();

    return (
        <div className="grid gap-1">
            <p
                id={headingId}
                className="px-3 text-xs font-bold tracking-eyebrow text-muted-foreground uppercase"
            >
                {group.label}
            </p>
            <ul aria-labelledby={headingId} className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
                {group.sections.map((section) => (
                    <SectionLink key={section.path} section={section} pathname={pathname} />
                ))}
            </ul>
        </div>
    );
}

export function SidebarNav(): ReactNode {
    const pathname = useLocation({ select: (location) => location.pathname });

    return (
        <nav aria-label="Seções" className="flex min-h-full flex-col justify-between gap-4">
            <div className="grid gap-4">
                <ul>
                    <SectionLink section={GETTING_STARTED_SECTION} pathname={pathname} />
                </ul>
                {WORK_NAV_GROUPS.map((group) => (
                    <SidebarGroup key={group.label} group={group} pathname={pathname} />
                ))}
            </div>
            <ul>
                <SupportLink pathname={pathname} />
            </ul>
        </nav>
    );
}
