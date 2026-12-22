import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";
import { renameEditFormSchema } from "#/modules/viral-formats/model/edit-commands";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import { renameMyEdit } from "#/modules/viral-formats/server/edit-functions";
import { Button } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
import { Dialog, DialogClose, DialogContent } from "#/shared/ui/dialog";
import { focusWhenShown } from "#/shared/ui/focus-when-shown";
import { FormAlert } from "#/shared/ui/form-alert";
import { fieldMessages } from "#/shared/ui/form-errors";
import { FORM_VALIDATION_LOGIC, validateOnBlur } from "#/shared/ui/form-validation-logic";
import {
    STEP_DIALOG_CONTENT_CLASS,
    STEP_DIALOG_SINGLE_CLASS,
    StepDialogFrame,
} from "#/shared/ui/step-dialog-frame";
import { TextField } from "#/shared/ui/text-field";
import { toErrorMessage } from "#/shared/ui/to-error-message";
import { submitFormOnce } from "#/shared/ui/submit-form-once";
import { useTrackPromise } from "#/shared/ui/use-track-promise";

const FALLBACK_ERROR_MESSAGE =
    "Não foi possível renomear a edição. Confira sua conexão e tente de novo.";

const TITLE_FIELD_ID = "edit-title";

/** The field id is known up front; aria-invalid only reaches the DOM a render later. */
function focusTitleField(): void {
    const titleField = document.getElementById(TITLE_FIELD_ID);

    if (titleField === null) {
        return;
    }

    titleField.focus();
}

interface RenameEditFormProps {
    edit: EditView;
    onDone: () => void;
}

function RenameEditForm({ edit, onDone }: RenameEditFormProps): ReactNode {
    const track = useTrackPromise();
    const queryClient = useQueryClient();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const form = useForm({
        defaultValues: { title: edit.title },
        validationLogic: FORM_VALIDATION_LOGIC,
        validators: { onDynamic: renameEditFormSchema },
        onSubmit: async ({ value }) => {
            setErrorMessage(null);

            try {
                await renameMyEdit({ data: { editId: edit.id, title: value.title } });
            } catch (error) {
                setErrorMessage(toErrorMessage(error, FALLBACK_ERROR_MESSAGE));
                return;
            }

            await invalidateEditSessionQueries(queryClient);
            onDone();
        },
        onSubmitInvalid: () => {
            focusTitleField();
        },
    });

    return (
        <form
            method="post"
            noValidate
            className="grid min-h-0"
            onSubmit={(event) => {
                event.preventDefault();
                track(submitFormOnce(form));
            }}
        >
            <StepDialogFrame
                kind="dialog"
                rail={null}
                progress={null}
                title="Renomear edição"
                description="O nome aparece na lista e no arquivo que você baixa."
                footer={
                    <>
                        <DialogClose>
                            <Button type="button" variant="ghost" className="text-muted-foreground">
                                Cancelar
                            </Button>
                        </DialogClose>
                        <form.Subscribe selector={(state) => state.isSubmitting}>
                            {(isSubmitting) => (
                                <Button
                                    type="submit"
                                    size="lg"
                                    className="ms-auto font-medium max-sm:flex-1"
                                    disabled={isSubmitting}
                                    aria-busy={isSubmitting}
                                >
                                    Salvar nome
                                </Button>
                            )}
                        </form.Subscribe>
                    </>
                }
            >
                <form.Field name="title">
                    {(field) => (
                        <TextField
                            ref={focusWhenShown}
                            id={TITLE_FIELD_ID}
                            label="Nome"
                            autoComplete="off"
                            value={field.state.value}
                            onBlur={validateOnBlur(field.handleBlur)}
                            onValueChange={field.handleChange}
                            errors={fieldMessages(field.state, renameEditFormSchema.shape.title)}
                        />
                    )}
                </form.Field>
                <FormAlert message={errorMessage} />
            </StepDialogFrame>
        </form>
    );
}

interface RenameEditDialogProps {
    edit: EditView;
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

export function RenameEditDialog({ edit, isOpen, onOpenChange }: RenameEditDialogProps): ReactNode {
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className={cn(STEP_DIALOG_CONTENT_CLASS, STEP_DIALOG_SINGLE_CLASS)}>
                <RenameEditForm edit={edit} onDone={() => onOpenChange(false)} />
            </DialogContent>
        </Dialog>
    );
}
