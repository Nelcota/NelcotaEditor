import ArrowRightIcon from "~icons/lucide/arrow-right";
import UserRoundIcon from "~icons/lucide/user-round";
import { useForm } from "@tanstack/react-form";
import { useQueryClient, useIsMutating } from "@tanstack/react-query";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { profileNameSchema } from "#/modules/auth/model/auth-forms";
import { renameUser } from "#/modules/auth/server/profile-functions";
import { AVATAR_CHANGE_MUTATION_KEY, AvatarStep } from "#/modules/auth/ui/components/avatar-step";
import { forgetCurrentUser } from "#/modules/auth/model/current-user-query";
import { ReadOnlyEmail } from "#/modules/auth/ui/components/read-only-email";
import { Button } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
import { Dialog, DialogContent } from "#/shared/ui/dialog";
import { focusWhenShown } from "#/shared/ui/focus-when-shown";
import { FormAlert } from "#/shared/ui/form-alert";
import { fieldMessages } from "#/shared/ui/form-errors";
import { toErrorMessage } from "#/shared/ui/to-error-message";
import { StepBackButton } from "#/shared/ui/step-back-button";
import {
    STEP_DIALOG_CONTENT_CLASS,
    STEP_DIALOG_WIDE_CLASS,
    StepDialogFrame,
} from "#/shared/ui/step-dialog-frame";
import { StepRail } from "#/shared/ui/step-rail";
import { TextField } from "#/shared/ui/text-field";
import { useSteps } from "#/shared/ui/use-steps";
import { submitFormOnce } from "#/shared/ui/submit-form-once";
import { useTrackPromise } from "#/shared/ui/use-track-promise";
import { FORM_VALIDATION_LOGIC, validateOnBlur } from "#/shared/ui/form-validation-logic";

const appRoute = getRouteApi("/_app");
const SAVE_FAILED_MESSAGE = "Não foi possível salvar o nome. Tente novamente.";

const STEPS = [
    {
        title: "Foto",
        hint: "Foto ou mascote",
        heading: "Escolha sua foto",
        description: "Envie uma foto ou use um mascote. A troca vale na hora.",
    },
    {
        title: "Nome",
        hint: "Como você aparece",
        heading: "Como devemos te chamar?",
        description: "O nome aparece na barra lateral.",
    },
] as const;

const PROFILE_NAME_ID = "profile-name";
const NAME_STEP_INDEX = 1;

export type ProfileStep = "photo" | "name";

const STEP_INDEXES: Record<ProfileStep, number> = { photo: 0, name: NAME_STEP_INDEX };

/** The name form: saves through the server, then reloads the signed-in user to show it. */
function useProfileNameForm(onDone: () => void) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const routeContext = appRoute.useRouteContext();
    const user = routeContext.user;
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const form = useForm({
        defaultValues: { name: user.name },
        validationLogic: FORM_VALIDATION_LOGIC,
        validators: { onDynamic: profileNameSchema },
        onSubmitInvalid: () => document.getElementById(PROFILE_NAME_ID)?.focus(),
        onSubmit: async ({ value }) => {
            setErrorMessage(null);

            try {
                await renameUser({ data: value });
            } catch (error) {
                setErrorMessage(toErrorMessage(error, SAVE_FAILED_MESSAGE));
                return;
            }

            await forgetCurrentUser(queryClient);
            await router.invalidate();
            onDone();
        },
    });

    return { form, errorMessage, email: user.email };
}

interface ProfileStepsProps {
    initialStep: ProfileStep;
    onDone: () => void;
}

function ProfileSteps({ initialStep, onDone }: ProfileStepsProps): ReactNode {
    const track = useTrackPromise();
    const steps = useSteps(STEPS, STEP_INDEXES[initialStep]);
    const step = steps.current;
    const { form, errorMessage, email } = useProfileNameForm(onDone);
    const isNameStep = steps.index === NAME_STEP_INDEX;
    // A photo still uploading would fail out of sight once its step is gone, so the step stays put.
    const isAvatarChanging = useIsMutating({ mutationKey: AVATAR_CHANGE_MUTATION_KEY }) > 0;
    let reachableIndex = STEPS.length - 1;

    if (isAvatarChanging === true) {
        reachableIndex = steps.index;
    }

    const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
        event.preventDefault();

        if (isAvatarChanging === true) {
            return;
        }

        if (isNameStep === false) {
            steps.goNext();
            return;
        }

        await submitFormOnce(form);
    };

    return (
        <form
            method="post"
            noValidate
            onSubmit={(event) => track(submit(event))}
            className="grid min-h-0"
        >
            <StepDialogFrame
                kind="dialog"
                rail={
                    <StepRail
                        title="Seu perfil"
                        icon={UserRoundIcon}
                        tone="default"
                        steps={STEPS}
                        currentIndex={steps.index}
                        reachableIndex={reachableIndex}
                        onStepSelect={steps.goTo}
                    />
                }
                progress={{ current: steps.index + 1, total: STEPS.length }}
                title={step.heading}
                description={step.description}
                footer={
                    <form.Subscribe selector={(state) => state.isSubmitting}>
                        {(isSubmitting) => (
                            <ProfileFooter
                                isNameStep={isNameStep}
                                isSubmitting={isSubmitting || isAvatarChanging}
                                onBack={steps.goBack}
                            />
                        )}
                    </form.Subscribe>
                }
            >
                {isNameStep === false && <AvatarStep />}
                {isNameStep === true && (
                    <form.Field name="name">
                        {(field) => (
                            <TextField
                                ref={focusWhenShown}
                                id={PROFILE_NAME_ID}
                                label="Nome"
                                autoComplete="name"
                                autoCapitalize="words"
                                value={field.state.value}
                                onBlur={validateOnBlur(field.handleBlur)}
                                onValueChange={field.handleChange}
                                errors={fieldMessages(field.state, profileNameSchema.shape.name)}
                            />
                        )}
                    </form.Field>
                )}
                {isNameStep === true && <ReadOnlyEmail email={email} />}
                {isNameStep === true && <FormAlert message={errorMessage} />}
            </StepDialogFrame>
        </form>
    );
}

interface ProfileFooterProps {
    isNameStep: boolean;
    isSubmitting: boolean;
    onBack: () => void;
}

function ProfileFooter({ isNameStep, isSubmitting, onBack }: ProfileFooterProps): ReactNode {
    if (isNameStep === false) {
        return (
            <Button
                type="submit"
                size="lg"
                className="ms-auto font-medium max-sm:flex-1"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
            >
                Continuar
                <ArrowRightIcon aria-hidden="true" />
            </Button>
        );
    }

    return (
        <>
            <StepBackButton onClick={onBack} />
            <Button
                type="submit"
                size="lg"
                className="ms-auto font-medium max-sm:flex-1"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
            >
                Salvar nome
            </Button>
        </>
    );
}

interface ProfileDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    initialStep: ProfileStep;
}

/** Photo and name in one dialog; it opens on whichever step the person asked for. */
export function ProfileDialog({
    isOpen,
    onOpenChange,
    initialStep,
}: ProfileDialogProps): ReactNode {
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className={cn(STEP_DIALOG_CONTENT_CLASS, STEP_DIALOG_WIDE_CLASS)}>
                <ProfileSteps initialStep={initialStep} onDone={() => onOpenChange(false)} />
            </DialogContent>
        </Dialog>
    );
}
