import ChevronLeftIcon from "~icons/lucide/chevron-left";
import ChevronRightIcon from "~icons/lucide/chevron-right";
import { useId, useRef } from "react";
import type { ReactNode } from "react";
import { useScrollEdges } from "#/shared/ui/use-scroll-edges";
import { Button } from "#/shared/ui/button";

const MOTION_ALLOWED = "(prefers-reduced-motion: no-preference)";
/** Less than a full width, so the last poster stays in view as a bridge to the next page. */
const PAGE_FRACTION = 0.85;

function chooseScrollBehavior(): ScrollBehavior {
    if (window.matchMedia(MOTION_ALLOWED).matches === true) {
        return "smooth";
    }

    return "auto";
}

interface EditShelfProps {
    title: string;
    count: number;
    /** The shelf's `<li>` items. */
    children: ReactNode;
}

/** A titled row of posters that scrolls sideways; the arrows page it where there is a mouse. */
export function EditShelf({ title, count, children }: EditShelfProps): ReactNode {
    const headingId = useId();
    const listRef = useRef<HTMLUListElement>(null);
    const edges = useScrollEdges(listRef);

    function page(direction: 1 | -1): void {
        const list = listRef.current;

        if (list === null) {
            return;
        }

        list.scrollBy({
            left: direction * list.clientWidth * PAGE_FRACTION,
            behavior: chooseScrollBehavior(),
        });
    }

    return (
        <section aria-labelledby={headingId} className="grid gap-3">
            <div className="flex items-end justify-between gap-4">
                <h2 id={headingId} className="flex items-baseline gap-2 text-lg font-bold">
                    {title}
                    <span className="text-sm font-medium text-muted-foreground tabular-nums">
                        {count}
                    </span>
                </h2>
                {(edges.canScrollBack || edges.canScrollForward) && (
                    <div className="flex gap-1 pointer-coarse:hidden">
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Voltar em ${title}`}
                            disabled={edges.canScrollBack === false}
                            onClick={() => page(-1)}
                        >
                            <ChevronLeftIcon aria-hidden="true" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Avançar em ${title}`}
                            disabled={edges.canScrollForward === false}
                            onClick={() => page(1)}
                        >
                            <ChevronRightIcon aria-hidden="true" />
                        </Button>
                    </div>
                )}
            </div>
            <ul
                ref={listRef}
                className="-mx-1 flex snap-x scroll-px-1 gap-3 overflow-x-auto px-1 pt-1 pb-3"
            >
                {children}
            </ul>
        </section>
    );
}
