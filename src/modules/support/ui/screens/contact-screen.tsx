import ArrowRightIcon from "~icons/lucide/arrow-right";
import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import type { ReactNode } from "react";
import { CONTACT_HONEYPOT_FIELD, contactFormSchema } from "#/modules/support/model/contact-form";
import type { ContactFormValues } from "#/modules/support/model/contact-form";
import { sendContactMessage } from "#/modules/support/server/contact-functions";
import { Button } from "#/shared/ui/button";
import { CaptchaField } from "#/shared/ui/captcha-field";
import { FormAlert } from "#/shared/ui/form-alert";
import { fieldMessages } from "#/shared/ui/form-errors";
import { focusFirstInvalidField } from "#/shared/ui/focus-first-invalid-field";
import { FORM_VALIDATION_LOGIC, validateOnBlur } from "#/shared/ui/form-validation-logic";
import { HoneypotField } from "#/shared/ui/honeypot-field";
import { TextAreaField } from "#/shared/ui/text-area-field";
import { TextField } from "#/shared/ui/text-field";
import { toErrorMessage } from "#/shared/ui/to-error-message";
import { CAPTCHA_PENDING_MESSAGE, useCaptcha } from "#/shared/ui/use-captcha";
import { submitFormOnce } from "#/shared/ui/submit-form-once";
import { useTrackPromise } from "#/shared/ui/use-track-promise";

const FIELD_NAMES = ["email", "message"] as const;
const FALLBACK_ERROR_MESSAGE =
    "Não foi possível enviar a mensagem. Confira sua conexão e tente de novo.";
const DEFAULT_VALUES: ContactFormValues = { email: "", message: "", [CONTACT_HONEYPOT_FIELD]: "" };

interface ContactScreenProps {
    /** Cloudflare Turnstile site key; null when the check is turned off. */
    captchaSiteKey: string | null;
    /** Null while support is open; otherwise the line saying it is paused. */
    pausedMessage: string | null;
}

function ContactForm({
    captchaSiteKey,
    onSent,
}: {
    captchaSiteKey: string | null;
    onSent: () => void;
}) {
    const track = useTrackPromise();
    const captcha = useCaptcha(captchaSiteKey);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const form = useForm({
        defaultValues: DEFAULT_VALUES,
        validationLogic: FORM_VALIDATION_LOGIC,
        validators: { onDynamic: contactFormSchema },
        onSubmitInvalid: ({ formApi }) => focusFirstInvalidField(FIELD_NAMES, formApi),
        onSubmit: async ({ value }) => {
            setErrorMessage(null);

            if (captcha.isWaitingForToken() === true) {
                setErrorMessage(CAPTCHA_PENDING_MESSAGE);
                return;
            }

            try {
                await sendContactMessage({ data: { ...value, captchaToken: captcha.readToken() } });
            } catch (error) {
                captcha.renew();
                setErrorMessage(toErrorMessage(error, FALLBACK_ERROR_MESSAGE));
                return;
            }

            onSent();
        },
    });

    return (
        <form
            method="post"
            noValidate
            className="grid gap-4"
            onSubmit={(event) => {
                event.preventDefault();
                track(submitFormOnce(form));
            }}
        >
            <form.Field name="email">
                {(field) => (
                    <TextField
                        id="email"
                        label="Seu email"
                        type="email"
                        autoComplete="email"
                        spellCheck={false}
                        autoCapitalize="none"
                        value={field.state.value}
                        onBlur={validateOnBlur(field.handleBlur)}
                        onValueChange={field.handleChange}
                        errors={fieldMessages(field.state, contactFormSchema.shape.email)}
                    />
                )}
            </form.Field>
            <form.Field name="message">
                {(field) => (
                    <TextAreaField
                        id="message"
                        label="Mensagem"
                        value={field.state.value}
                        onBlur={validateOnBlur(field.handleBlur)}
                        onValueChange={field.handleChange}
                        errors={fieldMessages(field.state, contactFormSchema.shape.message)}
                    />
                )}
            </form.Field>
            <form.Field name={CONTACT_HONEYPOT_FIELD}>
                {(field) => (
                    <HoneypotField
                        name={field.name}
                        value={field.state.value}
                        onValueChange={field.handleChange}
                    />
                )}
            </form.Field>
            <CaptchaField captcha={captcha} />
            <FormAlert message={errorMessage} />
            <form.Subscribe selector={(state) => state.isSubmitting}>
                {(isSubmitting) => (
                    <Button
                        type="submit"
                        size="lg"
                        disabled={isSubmitting}
                        aria-busy={isSubmitting}
                    >
                        Enviar mensagem
                        <ArrowRightIcon aria-hidden="true" />
                    </Button>
                )}
            </form.Subscribe>
        </form>
    );
}

/**
 * For people who cannot sign in: one form, the answer by email. The route puts it in the entry
 * card the sign-in screens share.
 */
export function ContactScreen({ captchaSiteKey, pausedMessage }: ContactScreenProps): ReactNode {
    const [isSent, setIsSent] = useState(false);

    if (pausedMessage !== null) {
        return <p className="text-muted-foreground">{pausedMessage}</p>;
    }

    if (isSent === true) {
        return (
            <p role="status" className="text-muted-foreground">
                Mensagem enviada. Respondemos no email informado.
            </p>
        );
    }

    return <ContactForm captchaSiteKey={captchaSiteKey} onSent={() => setIsSent(true)} />;
}
