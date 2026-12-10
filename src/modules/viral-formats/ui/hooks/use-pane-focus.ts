import { useEffect, useRef } from "react";
import type { RefObject } from "react";

function focusPickedPane(list: HTMLElement, heading: HTMLElement | null): void {
    // Both panes on screen: focus stays on the row the person used.
    if (list.checkVisibility() === true || heading === null) {
        return;
    }

    heading.focus();
}

function focusLeftRow(list: HTMLElement, leftEditId: string): void {
    const row = list.querySelector<HTMLElement>(`[data-edit-id="${leftEditId}"]`);

    if (row === null) {
        return;
    }

    row.focus();
}

/**
 * On a phone the list and the player take turns on screen. Focus follows to the pane that comes
 * in (the player's title, or the row the person left), so it never drops to the page. Nothing
 * moves on page load.
 */
export function usePaneFocus(
    pickedEditId: string | null,
    listRef: RefObject<HTMLElement | null>,
    headingRef: RefObject<HTMLHeadingElement | null>,
): void {
    const previousEditIdRef = useRef(pickedEditId);

    useEffect(() => {
        const previousEditId = previousEditIdRef.current;
        const list = listRef.current;
        previousEditIdRef.current = pickedEditId;

        if (previousEditId === pickedEditId || list === null) {
            return;
        }

        if (pickedEditId !== null) {
            focusPickedPane(list, headingRef.current);
            return;
        }

        if (previousEditId !== null) {
            focusLeftRow(list, previousEditId);
        }
    }, [pickedEditId, listRef, headingRef]);
}
