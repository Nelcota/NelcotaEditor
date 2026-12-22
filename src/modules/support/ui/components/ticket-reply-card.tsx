import { useForm, useStore } from "@tanstack/react-form";
import { useId, useState } from "react";
import type { ReactNode } from "react";
import { z } from "zod";
import { messageBodySchema } from "#/modules/support/model/support-ticket";
import { Button } from "#/shared/ui/button";
import { FormAlert } from "#/shared/ui/form-alert";
import { fieldMessages } from "#/shared/ui/form-errors";
import { focusFirstInvalidField } from "#/shared/ui/focus-first-invalid-field";
import { FORM_VALIDATION_LOGIC, validateOnBlur } from "#/shared/ui/form-validation-logic";
import { toErrorMessage } from "#/shared/ui/to-error-message";
import { submitFormOnce } from "#/shared/ui/submit-form-once";
import { useTrackPromise } from "#/shared/ui/use-track-promise";
import { useUnsavedChangesGuard } from "#/shared/ui/use-unsaved-changes-guard";

const FIELD_NAMES = ["reply"] as const;
const replySchema = z.object({ reply: messageBodySchema });
const FALLBACK_ERROR_MESSAGE =
    "Não foi possível enviar a resposta. Confira sua conexão e tente de novo.";

interface TicketReplyCardProps {
    /** The line beside the button: where the answer also goes, or that replying reopens. */
    hint: string;
    /** Sends the text; the box clears only once it resolves. */
    onSend: (message: string) => Promise<void>;
}

function useReplyForm(onSend: TicketReplyCardProps["onSend"]) {
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const form = useForm({
        defaultValues: { reply: "" },
        validationLogic: FORM_VALIDATION_LOGIC,
        validators: { onDynamic: replySchema },
        onSubmitInvalid: ({ formApi }) => focusFirstInvalidField(FIELD_NAMES, formApi),
        onSubmit: async ({ value, formApi }) => {
            setErrorMessage(null);

            try {
                await onSend(value.reply.trim());
            } catch (error) {
                setErrorMessage(toErrorMessage(error, FALLBACK_ERROR_MESSAGE));
                return;
            }

            formApi.reset();
        },
    });
    useUnsavedChangesGuard(useStore(form.store, (state) => state.isDirty));

    return { form, errorMessage };
}

/** The answer box as one card: the label on top, a borderless text area, the hint and the reply action. */
export function TicketReplyCard({ hint, onSend }: TicketReplyCardProps): ReactNode {
    const track = useTrackPromise();
    const hintId = useId();
    const errorId = useId();
    const { form, errorMessage } = useReplyForm(onSend);
    const isSending = useStore(form.store, (state) => state.isSubmitting);

    return (
        <form
            method="post"
            noValidate
            className="grid grid-cols-1 gap-3 rounded-2xl border border-card-border bg-card p-3 @sm:p-5 transition-[border-color,box-shadow] focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-ring/30"
            onSubmit={(event) => {
                event.preventDefault();
                track(submitFormOnce(form));
            }}
        >
            <form.Field name="reply">
                {(field) => {
                    const errors = fieldMessages(field.state, replySchema.shape.reply);
                    const hasErrors = errors.length > 0;

                    return (
                        <div className="grid gap-2">
                            <label htmlFor="reply" className="text-sm text-muted-foreground">
                                Responder
                            </label>
                            <textarea
                                id="reply"
                                name="reply"
                                rows={3}
                                readOnly={isSending}
                                value={field.state.value}
                                onBlur={validateOnBlur(field.handleBlur)}
                                onChange={(event) => field.handleChange(event.target.value)}
                                aria-invalid={hasErrors}
                                aria-describedby={`${hintId} ${errorId}`}
                                className="min-h-20 w-full min-w-0 resize-y rounded-md bg-transparent text-base focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                            />
                            <p id={errorId} className="text-sm text-destructive">
                                {errors.join(" ")}
                            </p>
                        </div>
                    );
                }}
            </form.Field>
            <FormAlert message={errorMessage} />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p id={hintId} className="text-meta text-muted-foreground">
                    {hint}
                </p>
                <Button
                    className="px-2 @sm:px-4"
                    type="submit"
                    disabled={isSending}
                    aria-busy={isSending}
                >
                    Responder
                </Button>
            </div>
        </form>
    );
}
