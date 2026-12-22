import { revalidateLogic } from "@tanstack/react-form";
import type { FocusEventHandler } from "react";

/**
 * Every form checks on submit, then on each change once its errors show. With an `onSubmit`
 * validator instead, blurring a field cleared its error even while the field was still empty.
 */
export const FORM_VALIDATION_LOGIC = revalidateLogic({
    mode: "submit",
    modeAfterSubmission: "change",
});

// An inline error can move the button out from under the pointer between press and release.
// The submit handler validates the whole form. Tab still validates the field on its own.
export function validateOnBlur(
    handleBlur: () => void,
): FocusEventHandler<HTMLInputElement | HTMLTextAreaElement> {
    return (event) => {
        const target = event.relatedTarget;
        const control = event.currentTarget;
        // Closing a dialog also blurs its field, including during a Strict Mode remount.
        if (control.closest("dialog:not([open])") !== null) {
            return;
        }

        if (
            target instanceof HTMLButtonElement &&
            target.type === "submit" &&
            target.form === control.form &&
            target.matches(":active")
        ) {
            return;
        }

        handleBlur();
    };
}
