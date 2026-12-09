import TrashIcon from "~icons/lucide/trash-2";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import type { SessionVideo } from "#/modules/viral-formats/model/edit-session";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogTrigger,
} from "#/shared/ui/alert-dialog";
import { Button } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
import { FormAlert } from "#/shared/ui/form-alert";
import {
    STEP_DIALOG_CONTENT_CLASS,
    STEP_DIALOG_SINGLE_CLASS,
    StepDialogFrame,
} from "#/shared/ui/step-dialog-frame";
import { toErrorMessage } from "#/shared/ui/to-error-message";

const DELETE_ERROR_MESSAGE = "Não foi possível excluir o vídeo. Tente de novo.";

export interface SessionVideoDeletion {
    deleteVideo: (videoId: string) => Promise<void>;
    focusBatch: () => void;
}

export function SessionDeleteVideoButton({
    video,
    deletion,
}: {
    video: SessionVideo;
    deletion: SessionVideoDeletion;
}): ReactNode {
    const { deleteVideo, focusBatch } = deletion;
    const queryClient = useQueryClient();
    const [isOpen, setIsOpen] = useState(false);
    const hasDeleted = useRef(false);
    const remove = useMutation({
        mutationFn: () => deleteVideo(video.id),
        onSuccess: async () => {
            hasDeleted.current = true;
            setIsOpen(false);
            await invalidateEditSessionQueries(queryClient);
        },
    });

    function changeOpen(nextIsOpen: boolean): void {
        if (remove.isPending) {
            return;
        }

        if (nextIsOpen) {
            hasDeleted.current = false;
        }

        remove.reset();
        setIsOpen(nextIsOpen);
    }

    return (
        <AlertDialog open={isOpen} onOpenChange={changeOpen}>
            <AlertDialogTrigger asChild>
                <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Excluir vídeo ${video.title}`}
                    className="absolute end-2 top-2 bg-stage/80 text-stage-foreground not-disabled:hover:bg-stage not-disabled:hover:text-stage-foreground"
                >
                    <TrashIcon aria-hidden="true" />
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent
                className={cn(
                    STEP_DIALOG_CONTENT_CLASS,
                    STEP_DIALOG_SINGLE_CLASS,
                    "max-h-dvh overflow-y-auto overscroll-contain",
                )}
                onCloseAutoFocus={(event) => {
                    if (hasDeleted.current) {
                        event.preventDefault();
                        focusBatch();
                    }
                }}
            >
                <StepDialogFrame
                    kind="alert"
                    rail={null}
                    progress={null}
                    title="Excluir vídeo?"
                    description={
                        <>
                            O arquivo <strong>{video.title}</strong> será apagado do Editor Oculto e
                            removido do lote. Para usá-lo de novo, envie o arquivo novamente.
                        </>
                    }
                    footer={
                        <>
                            <AlertDialogCancel
                                variant="ghost"
                                size="lg"
                                className="text-muted-foreground"
                                disabled={remove.isPending}
                            >
                                Cancelar
                            </AlertDialogCancel>
                            <Button
                                type="button"
                                variant="destructive"
                                size="lg"
                                className="ms-auto max-sm:flex-1"
                                isLoading={remove.isPending}
                                loadingLabel="Excluindo…"
                                onClick={() => remove.mutate()}
                            >
                                Excluir vídeo
                            </Button>
                        </>
                    }
                >
                    {remove.isError && (
                        <FormAlert message={toErrorMessage(remove.error, DELETE_ERROR_MESSAGE)} />
                    )}
                </StepDialogFrame>
            </AlertDialogContent>
        </AlertDialog>
    );
}
