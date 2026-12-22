import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
    SECTION_LINK_ACTIVE_OPTIONS,
    getSectionAriaCurrent,
} from "#/modules/shell/model/nav-sections";
import type { NavSection, NavSectionState } from "#/modules/shell/model/nav-sections";
import { SectionIcon } from "#/modules/shell/ui/components/section-icon";
import { cn } from "#/shared/ui/cn";

const TAB_CLASS =
    "relative grid min-h-16 @max-2xs/phone-tabs:min-h-11 @max-2xs/phone-tabs:content-center min-w-0 grid-cols-1 content-start justify-items-center gap-1 py-2 text-xs font-medium text-muted-foreground outline-none transition-[color,background-color,scale] hover:bg-foreground/5 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring motion-safe:active:scale-99 [&>svg]:size-6";

const ACTIVE_TAB_CLASS =
    "text-primary-ink before:absolute before:inset-x-0 before:top-0 before:mx-auto before:w-6 before:border-t-2 before:border-current";

const STATE_CLASSES: Record<NavSectionState, string> = {
    current: ACTIVE_TAB_CLASS,
    parent: ACTIVE_TAB_CLASS,
    none: "",
};

interface SectionTabLinkProps {
    section: NavSection;
    state: NavSectionState;
    hasActivity: boolean;
    className?: string;
}

/** A section as an icon with its name underneath in the phone tab bar. */
export function SectionTabLink({
    section,
    state,
    hasActivity,
    className,
}: SectionTabLinkProps): ReactNode {
    const label = section.label;
    const shortLabel = section.shortLabel ?? label;
    // The full name stays the accessible one; the short one only has to fit under the icon.
    let accessibleName = label;

    if (hasActivity === true) {
        accessibleName = `${label}, processando`;
    }

    return (
        <Link
            to={section.path}
            activeOptions={SECTION_LINK_ACTIVE_OPTIONS}
            aria-current={getSectionAriaCurrent(state)}
            aria-label={accessibleName}
            className={cn(TAB_CLASS, STATE_CLASSES[state], className)}
        >
            <SectionIcon section={section} state={state} />
            <span className="min-w-0 max-w-full text-center leading-tight wrap-anywhere @max-2xs/phone-tabs:hidden">
                {shortLabel}
            </span>
            {hasActivity === true && (
                <span
                    aria-hidden="true"
                    className="absolute top-3 start-[calc(50%+8px)] size-2 rounded-full bg-primary ring-2 ring-background"
                />
            )}
        </Link>
    );
}
