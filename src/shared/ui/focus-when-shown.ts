/**
 * A callback ref for the field a person acts on next, right after their own action showed it
 * (opening a dialog, reaching a step). Focus moves only then, never on page load.
 */
export function focusWhenShown(element: HTMLElement | null): void {
    if (element === null) {
        return;
    }

    // Child refs run before the parent calls showModal(). Let the browser focus the field then.
    if (element.closest("dialog:not([open])") !== null) {
        element.setAttribute("autofocus", "");
        return;
    }

    element.focus();
}
