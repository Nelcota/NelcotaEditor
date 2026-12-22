import type { z } from "zod";

function readMessage(error: unknown): string | null {
    if (typeof error === "string") {
        return error;
    }

    if (typeof error !== "object" || error === null || "message" in error === false) {
        return null;
    }

    const message = error.message;

    if (typeof message !== "string") {
        return null;
    }

    return message;
}

/** TanStack Form keeps validator issues as unknown values; this turns them into text. */
function toErrorMessages(errors: ReadonlyArray<unknown>): Array<string> {
    const messages = errors.map(readMessage).filter((message) => message !== null);
    return [...new Set(messages)];
}

interface TextFieldState {
    value: string;
    meta: { isBlurred: boolean; errors: ReadonlyArray<unknown> };
}

// A form-level blur validator would flag every empty field, including untouched siblings.
// Preview only this field's rule until TanStack supplies a submit or server error.
export function fieldMessages(
    state: TextFieldState,
    schema: z.ZodType<string, string>,
): Array<string> {
    const { value, meta } = state;
    const errors = meta.errors;
    if (errors.length > 0 || meta.isBlurred === false) {
        return toErrorMessages(errors);
    }

    const result = schema.safeParse(value);
    if (result.success === false) {
        return toErrorMessages(result.error.issues);
    }

    return [];
}
