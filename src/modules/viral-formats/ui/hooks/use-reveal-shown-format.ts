import { useEffect } from "react";
import type { RefObject } from "react";

const MOTION_ALLOWED = "(prefers-reduced-motion: no-preference)";

function chooseScrollBehavior(): ScrollBehavior {
    if (window.matchMedia(MOTION_ALLOWED).matches === true) {
        return "smooth";
    }

    return "auto";
}

/**
 * The covers sit below the showcase, so on a short screen picking one changes a showcase that is
 * scrolled out of view and the click seems to do nothing. Brings the showcase back up then.
 */
export function useRevealShownFormat(
    showcaseRef: RefObject<HTMLElement | null>,
    shownId: string,
): void {
    useEffect(() => {
        const showcase = showcaseRef.current;

        if (showcase === null || shownId.length === 0) {
            return;
        }

        if (showcase.getBoundingClientRect().top >= 0) {
            return;
        }

        showcase.scrollIntoView({ block: "start", behavior: chooseScrollBehavior() });
    }, [showcaseRef, shownId]);
}
