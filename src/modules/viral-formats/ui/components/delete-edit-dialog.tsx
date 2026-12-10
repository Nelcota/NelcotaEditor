import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import type { ReactNode } from "react";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import { deleteMyEdit } from "#/modules/viral-formats/server/edit-functions";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
} from "#/shared/ui/alert-dialog";
import { cn } from "#/shared/ui/cn";
import { FormAlert } from "#/shared/ui/form-alert";
import {
    STEP_DIALOG_CONTENT_CLASS,
    STEP_DIALOG_SINGLE_CLASS,
    StepDialogFrame,
} from "#/shared/ui/step-dialog-frame";
import { toErrorMessage } from "#/shared/ui/to-error-message";

const FALLBACK_ERROR_MESSAGE =
    "Não foi possível excluir a edição. Confira sua conexão e tente de novo.";

/** The panel and its menu are gone after a delete, so focus goes to the page content. */
function focusMainContent(event: Event): void {
    const main = document.getElementById("main");

    if (main === null) {
        return;
    }

    event.preventDefault();
    main.focus();
}

interface DeleteEditDialogProps {
    edit: EditView;
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

/** Deleting is permanent, so it asks first and names the edit; the raw video stays. */
export function DeleteEditDialog({ edit, isOpen, onOpenChange }: DeleteEditDialogProps): ReactNode {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    // A ref, not mutation state: the dialog closes inside onSuccess, before isSuccess turns true.
    const hasDeletedRef = useRef(false);
    const deletion = useMutation({
        mutationFn: async () => await deleteMyEdit({ data: { editId: edit.id } }),
        onSuccess: async () => {
            hasDeletedRef.current = true;
            onOpenChange(false);
            await navigate({ to: "/edits", search: {}, replace: true, resetScroll: false });
            await invalidateEditSessionQueries(queryClient);
        },
    });
    let errorMessage: string | null = null;

    if (deletion.isError === true) {
        errorMessage = toErrorMessage(deletion.error, FALLBACK_ERROR_MESSAGE);
    }

    // A failure belongs to the attempt the person just closed; reopening starts clean.
    const changeOpen = (nextIsOpen: boolean): void => {
        if (deletion.isPending === true) {
            return;
        }

        deletion.reset();
        onOpenChange(nextIsOpen);
    };

    return (
        <AlertDialog open={isOpen} onOpenChange={changeOpen}>
            <AlertDialogContent
                className={cn(STEP_DIALOG_CONTENT_CLASS, STEP_DIALOG_SINGLE_CLASS)}
                onCloseAutoFocus={(event) => {
                    if (hasDeletedRef.current === true) {
                        focusMainContent(event);
                    }
                }}
            >
                <StepDialogFrame
                    kind="alert"
                    rail={null}
                    progress={null}
                    title="Excluir edição?"
                    description={
                        <>
                            A edição <strong className="wrap-anywhere">{edit.title}</strong> será
                            apagada. O vídeo bruto continua guardado. Não tem lixeira.
                        </>
                    }
                    footer={
                        <>
                            <AlertDialogCancel
                                variant="ghost"
                                className="text-muted-foreground"
                                disabled={deletion.isPending}
                            >
                                Cancelar
                            </AlertDialogCancel>
                            <AlertDialogAction
                                variant="destructive"
                                size="lg"
                                className="ms-auto max-sm:flex-1"
                                disabled={deletion.isPending}
                                aria-busy={deletion.isPending}
                                onClick={(event) => {
                                    // Stays open while it works, so a failure can be shown here.
                                    event.preventDefault();
                                    deletion.mutate();
                                }}
                            >
                                Excluir edição
                            </AlertDialogAction>
                        </>
                    }
                >
                    <FormAlert message={errorMessage} />
                </StepDialogFrame>
            </AlertDialogContent>
        </AlertDialog>
    );
}
