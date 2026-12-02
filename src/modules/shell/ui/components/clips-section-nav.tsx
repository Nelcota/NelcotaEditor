import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SECTION_LINK_ACTIVE_OPTIONS } from "#/modules/shell/model/nav-sections";

const LINK_CLASS =
    "-mb-px flex min-h-11 items-center border-b-2 border-transparent text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99 aria-[current=page]:border-primary-ink aria-[current=page]:text-foreground";

export function ClipsSectionNav(): ReactNode {
    return (
        <nav
            aria-label="Seções de cortes"
            className="flex flex-wrap gap-x-6 gap-y-1 border-b border-card-border"
        >
            <Link to="/clips" activeOptions={SECTION_LINK_ACTIVE_OPTIONS} className={LINK_CLASS}>
                Meus cortes
            </Link>
            <Link to="/overview" activeOptions={SECTION_LINK_ACTIVE_OPTIONS} className={LINK_CLASS}>
                Resultados
            </Link>
        </nav>
    );
}
