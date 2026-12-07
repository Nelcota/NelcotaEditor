import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/**
 * Moves focus to the element once it appears, so a screen reader announces a page that replaced
 * the previous one after a client navigation. The element needs tabIndex={-1}.
 */
export function useFocusOnMount<Target extends HTMLElement>(): RefObject<Target | null> {
    const targetRef = useRef<Target>(null);

    useEffect(() => {
        targetRef.current?.focus();
    }, []);

    return targetRef;
}
