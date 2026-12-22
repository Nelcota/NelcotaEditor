import ChevronRightIcon from "~icons/lucide/chevron-right";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useBreadcrumbs } from "#/modules/shell/ui/hooks/use-breadcrumbs";
import type { Crumb } from "#/modules/shell/ui/hooks/use-breadcrumbs";
import { BrandMark } from "#/shared/ui/brand-logo";
import { cn } from "#/shared/ui/cn";

/** Phones show the brand mark, which already leads home, so only the last two crumbs fit. */
const CRUMBS_ON_PHONES = 2;

function CrumbItem({ crumb, isLast }: { crumb: Crumb; isLast: boolean }): ReactNode {
    const to = crumb.to;

    if (isLast === true || to === undefined) {
        return (
            <span aria-current="page" className="min-w-0 font-semibold text-foreground">
                {crumb.label}
            </span>
        );
    }

    return (
        <Link
            to={to}
            className="min-w-0 rounded-md text-muted-foreground outline-none transition-[color,scale] hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99"
        >
            <span className="block text-pretty">{crumb.label}</span>
        </Link>
    );
}

/**
 * The top of the panel: the breadcrumb on the leading side and the page's own tools trailing.
 * Phones, without the sidebar, start it with the brand mark.
 */
export function PageBar({ children }: { children?: ReactNode }): ReactNode {
    const crumbs = useBreadcrumbs();
    const lastIndex = crumbs.length - 1;
    const firstIndexOnPhones = crumbs.length - CRUMBS_ON_PHONES;

    return (
        <div className="@container/bar flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 ps-4 pe-2 md:ps-8 md:pe-6">
            <Link
                to="/getting-started"
                aria-label="Editor Oculto, ir para o início"
                className="shrink-0 rounded-lg outline-none focus-visible:ring-4 focus-visible:ring-ring md:hidden"
            >
                <BrandMark className="h-6" isAnimated />
            </Link>
            <nav
                aria-label="Você está em"
                className="min-w-0 flex-1 @max-3xs/bar:order-last @max-3xs/bar:basis-full"
            >
                <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm wrap-anywhere">
                    {crumbs.map((crumb, index) => (
                        <li
                            key={`${crumb.to ?? "current"}-${crumb.label}`}
                            className={cn(
                                "flex min-w-0 max-w-full items-center gap-2",
                                index < firstIndexOnPhones && "max-md:hidden",
                            )}
                        >
                            {index > 0 && (
                                <ChevronRightIcon
                                    aria-hidden="true"
                                    className={cn(
                                        "size-3.5 shrink-0 text-muted-foreground",
                                        index === firstIndexOnPhones && "max-md:hidden",
                                    )}
                                />
                            )}
                            <CrumbItem crumb={crumb} isLast={index === lastIndex} />
                        </li>
                    ))}
                </ol>
            </nav>
            <div className="ms-auto flex shrink-0 items-center gap-1">{children}</div>
        </div>
    );
}
