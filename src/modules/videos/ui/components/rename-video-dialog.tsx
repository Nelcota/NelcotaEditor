import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { updateVideoTitle } from "#/modules/videos/server/video-edit-functions";
import { renameVideoFormSchema } from "#/modules/video-records/model/video-title";
import type { VideoSummary } from "#/modules/videos/model/video-views";
import { toErrorMessage } from "#/shared/ui/to-error-message";
import { invalidateVideoQueries } from "#/modules/videos/model/video-queries";
import { Button } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
import { Dialog, DialogClose, DialogContent } from "#/shared/ui/dialog";
import { focusWhenShown } from "#/shared/ui/focus-when-shown";
import { FormAlert } from "#/shared/ui/form-alert";
import { fieldMessages } from "#/shared/ui/form-errors";
import {
    STEP_DIALOG_CONTENT_CLASS,
    STEP_DIALOG_SINGLE_CLASS,
    StepDialogFrame,
} from "#/shared/ui/step-dialog-frame";
import { TextField } from "#/shared/ui/text-field";
import { submitFormOnce } from "#/shared/ui/submit-form-once";
import { useTrackPromise } from "#/shared/ui/use-track-promise";
import { FORM_VALIDATION_LOGIC, validateOnBlur } from "#/shared/ui/form-validation-logic";

const FALLBACK_ERROR_MESSAGE =
    "Não foi possível renomear o vídeo. Confira sua conexão e tente de novo.";

const TITLE_FIELD_ID = "video-title";

/** The field id is known up front; aria-invalid only reaches the DOM a render later. */
function focusTitleField(): void {
    const titleField = document.getElementById(TITLE_FIELD_ID);

    if (titleField === null) {
        return;
    }

    titleField.focus();
}

interface RenameVideoFormProps {
    video: VideoSummary;
    onDone: () => void;
}

function RenameVideoForm({ video, onDone }: RenameVideoFormProps) {
    const track = useTrackPromise();
    const queryClient = useQueryClient();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const form = useForm({
        defaultValues: { title: video.title },
        validationLogic: FORM_VALIDATION_LOGIC,
        validators: { onDynamic: renameVideoFormSchema },
        onSubmit: async ({ value }) => {
            setErrorMessage(null);

            try {
                await updateVideoTitle({ data: { videoId: video.id, title: value.title } });
            } catch (error) {
                setErrorMessage(toErrorMessage(error, FALLBACK_ERROR_MESSAGE));
                return;
            }

            await invalidateVideoQueries(queryClient);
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
                title="Renomear vídeo"
                description="O título aparece na lista e na busca. Os títulos dos cortes não mudam."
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
                                    Salvar título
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
                            label="Título"
                            autoComplete="off"
                            value={field.state.value}
                            onBlur={validateOnBlur(field.handleBlur)}
                            onValueChange={field.handleChange}
                            errors={fieldMessages(field.state, renameVideoFormSchema.shape.title)}
                        />
                    )}
                </form.Field>
                <FormAlert message={errorMessage} />
            </StepDialogFrame>
        </form>
    );
}

interface RenameVideoDialogProps {
    video: VideoSummary;
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

/** The title only names the video here; the clips keep the titles Brilho wrote. */
export function RenameVideoDialog({ video, isOpen, onOpenChange }: RenameVideoDialogProps) {
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className={cn(STEP_DIALOG_CONTENT_CLASS, STEP_DIALOG_SINGLE_CLASS)}>
                <RenameVideoForm video={video} onDone={() => onOpenChange(false)} />
            </DialogContent>
        </Dialog>
    );
}
