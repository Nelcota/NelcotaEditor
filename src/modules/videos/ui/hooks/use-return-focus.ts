import { useState } from "react";

/** The element that had focus, if any; <body> means nothing did (a reload on ?newVideo=true). */
function findFocusedElement(): HTMLElement | null {
    const active = document.activeElement;

    if (active instanceof HTMLElement && active !== document.body) {
        return active;
    }

    return null;
}

/**
 * A dialog opened without a Radix trigger (from the URL, or from more than one button) would drop
 * focus on <body> when it closes. This goes back to whatever opened it, or to the page content.
 */
export function useReturnFocus(isOpen: boolean): (event: Event) => void {
    const [wasOpen, setWasOpen] = useState(isOpen);
    const [opener, setOpener] = useState<HTMLElement | null>(null);

    // Read while rendering the opening, since the dialog's autofocused field takes focus as soon
    // as it mounts. Adjusting state while rendering is React's documented pattern for this.
    if (isOpen !== wasOpen) {
        setWasOpen(isOpen);

        if (isOpen === true) {
            setOpener(findFocusedElement());
        }
    }

    return (event: Event) => {
        event.preventDefault();

        if (opener !== null && opener.isConnected === true) {
            opener.focus();
            return;
        }

        const main = document.getElementById("main");

        if (main === null) {
            return;
        }

        main.focus();
    };
}
