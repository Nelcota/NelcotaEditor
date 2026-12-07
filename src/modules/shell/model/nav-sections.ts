import BookOpenIcon from "~icons/lucide/book-open";
import CircleHelpIcon from "~icons/lucide/circle-help";
import ClapperboardIcon from "~icons/lucide/clapperboard";
import EllipsisIcon from "~icons/lucide/ellipsis";
import HouseIcon from "~icons/lucide/house";
import LayersIcon from "~icons/lucide/layers";
import ScissorsIcon from "~icons/lucide/scissors";
import ShieldIcon from "~icons/lucide/shield";
import UserRoundIcon from "~icons/lucide/user-round";
import type { ActiveOptions } from "@tanstack/react-router";
import type { IconComponent } from "#/shared/ui/icon-component";

export type SectionPath =
    | "/getting-started"
    | "/formats"
    | "/lessons"
    | "/edits"
    | "/clips"
    | "/more"
    | "/account"
    | "/support"
    | "/admin";

export interface NavSection {
    path: SectionPath;
    label: string;
    icon: IconComponent;
    /** A name that fits the phone tab bar, part of the full one so voice control still finds it. */
    shortLabel?: string;
    /** Pages that live elsewhere in the address but belong to this section (a video, in Meus cortes). */
    childPaths?: ReadonlyArray<string>;
}

export interface NavGroup {
    label: string;
    sections: ReadonlyArray<NavSection>;
}

/**
 * "current" is the page you are on; "parent" is the section a deeper page belongs to (Meus cortes
 * while a video is open), so the navigation still says where you are.
 */
export type NavSectionState = "current" | "parent" | "none";

/**
 * The router sets aria-current="page" on every active link, over our own value, and by default a
 * link is active on every page under its path. Only the page itself is current, whatever its
 * search; the section of a deeper page is styled through data-parent.
 */
export const SECTION_LINK_ACTIVE_OPTIONS = {
    exact: true,
    includeSearch: false,
} as const satisfies ActiveOptions;

export const START_PATH = "/getting-started";
export const CLIPS_PATH = "/clips";
const ADMIN_PATH = "/admin";

export const GETTING_STARTED_SECTION: NavSection = {
    path: START_PATH,
    label: "Início",
    icon: HouseIcon,
};

export const FORMATS_SECTION: NavSection = {
    path: "/formats",
    label: "Formatos Virais",
    shortLabel: "Formatos",
    icon: ClapperboardIcon,
};

const LESSONS_SECTION: NavSection = {
    path: "/lessons",
    label: "Aulas",
    icon: BookOpenIcon,
};

export const EDITS_SECTION: NavSection = {
    path: "/edits",
    label: "Minhas edições",
    shortLabel: "Edições",
    icon: LayersIcon,
};

export const CLIPS_SECTION: NavSection = {
    path: CLIPS_PATH,
    label: "Meus cortes",
    shortLabel: "Cortes",
    icon: ScissorsIcon,
    childPaths: ["/videos", "/overview", "/clips-getting-started"],
};

const ACCOUNT_SECTION: NavSection = {
    path: "/account",
    label: "Conta",
    icon: UserRoundIcon,
    childPaths: ["/claude", "/preferences", "/usage"],
};

export const SUPPORT_SECTION: NavSection = {
    path: "/support",
    label: "Suporte",
    icon: CircleHelpIcon,
};

/** Shown to admins only; the admin routes and server functions check the role on their own. */
const ADMIN_SECTION: NavSection = {
    path: ADMIN_PATH,
    label: "Admin",
    icon: ShieldIcon,
};

export const WORK_NAV_GROUPS: ReadonlyArray<NavGroup> = [
    { label: "Editor", sections: [FORMATS_SECTION, EDITS_SECTION, LESSONS_SECTION] },
    { label: "Cortes", sections: [CLIPS_SECTION] },
];

export const WORK_NAV_SECTIONS: ReadonlyArray<NavSection> = [
    GETTING_STARTED_SECTION,
    ...WORK_NAV_GROUPS.flatMap((group) => group.sections),
];

export const MORE_NAV_SECTIONS: ReadonlyArray<NavSection> = [
    LESSONS_SECTION,
    SUPPORT_SECTION,
    ACCOUNT_SECTION,
];
export const ADMIN_MORE_NAV_SECTIONS = [...MORE_NAV_SECTIONS, ADMIN_SECTION];

const MORE_SECTION: NavSection = {
    path: "/more",
    label: "Mais",
    icon: EllipsisIcon,
    childPaths: ADMIN_MORE_NAV_SECTIONS.flatMap((section) => [
        section.path,
        ...(section.childPaths ?? []),
    ]),
};

export const PHONE_SECTIONS: ReadonlyArray<NavSection> = [
    GETTING_STARTED_SECTION,
    FORMATS_SECTION,
    EDITS_SECTION,
    CLIPS_SECTION,
    MORE_SECTION,
];

export function getSectionAriaCurrent(state: NavSectionState): "page" | "location" | undefined {
    if (state === "current") {
        return "page";
    }

    if (state === "parent") {
        return "location";
    }

    return undefined;
}

export function isAccountNavigationActive(pathname: string): boolean {
    return (
        getSectionState(ACCOUNT_SECTION, pathname) !== "none" ||
        getSectionState(ADMIN_SECTION, pathname) !== "none"
    );
}

/** A path and every page under it ("/videos" holds "/videos/abc"). */
function isUnder(pathname: string, path: string): boolean {
    return pathname === path || pathname.startsWith(`${path}/`);
}

export function getSectionState(section: NavSection, pathname: string): NavSectionState {
    const path = section.path;
    const childPaths = section.childPaths ?? [];

    if (pathname === path || pathname === `${path}/`) {
        return "current";
    }

    if (isUnder(pathname, path) === true) {
        return "parent";
    }

    if (childPaths.some((childPath) => isUnder(pathname, childPath)) === true) {
        return "parent";
    }

    return "none";
}
