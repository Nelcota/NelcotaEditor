import ChevronRightIcon from "~icons/lucide/chevron-right";
import { Link, getRouteApi } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ADMIN_MORE_NAV_SECTIONS, MORE_NAV_SECTIONS } from "#/modules/shell/model/nav-sections";
import { SIDEBAR_ITEM_CLASS } from "#/modules/shell/ui/components/sidebar-item-class";
import { PageHeader } from "#/shared/ui/page-header";

const appRoute = getRouteApi("/_app");

export function MoreScreen(): ReactNode {
    const { user } = appRoute.useRouteContext();
    let sections = MORE_NAV_SECTIONS;

    if (user.isAdmin === true) {
        sections = ADMIN_MORE_NAV_SECTIONS;
    }

    return (
        <div className="grid w-full max-w-xl gap-8">
            <PageHeader title="Mais" description="Outras seções do Editor Oculto." />
            <nav
                aria-label="Outras seções"
                className="rounded-2xl border border-card-border bg-card p-2"
            >
                <ul className="grid gap-1">
                    {sections.map((section) => {
                        const Icon = section.icon;

                        return (
                            <li key={section.path}>
                                <Link to={section.path} className={SIDEBAR_ITEM_CLASS}>
                                    <Icon aria-hidden="true" />
                                    <span className="min-w-0 flex-1">{section.label}</span>
                                    <ChevronRightIcon
                                        aria-hidden="true"
                                        className="size-4! rtl:rotate-180"
                                    />
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </div>
    );
}
