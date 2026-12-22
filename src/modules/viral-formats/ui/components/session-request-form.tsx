import ArrowRightIcon from "~icons/lucide/arrow-right";
import { useForm, useStore } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import type { ReactNode } from "react";
import { z } from "zod";
import {
    EDIT_SESSION_REQUEST_LABEL,
    EMPTY_SESSION_MESSAGE,
    MAX_SESSION_NOTE_LENGTH,
    MAX_SESSION_NOTES,
    sessionAdjustmentSchema,
} from "#/modules/viral-formats/model/edit-session";
import type { EditWorkspace } from "#/modules/viral-formats/model/edit-session";
import type { EditFormat } from "#/modules/viral-formats/model/edit-status";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import {
    addNoteToMyEditSession,
    queueMyEditSession,
} from "#/modules/viral-formats/server/edit-session-functions";
import { SessionAdjustments } from "#/modules/viral-formats/ui/components/session-adjustments";
import { Button } from "#/shared/ui/button";
import { focusFirstInvalidField } from "#/shared/ui/focus-first-invalid-field";
import { FormAlert } from "#/shared/ui/form-alert";
import { fieldMessages } from "#/shared/ui/form-errors";
import { TextAreaField } from "#/shared/ui/text-area-field";
import { FORM_VALIDATION_LOGIC, validateOnBlur } from "#/shared/ui/form-validation-logic";
import { toErrorMessage } from "#/shared/ui/to-error-message";
import { submitFormOnce } from "#/shared/ui/submit-form-once";
import { useTrackPromise } from "#/shared/ui/use-track-promise";
import { useUnsavedChangesGuard } from "#/shared/ui/use-unsaved-changes-guard";

const FORM_SCHEMA = z.object({ adjustment: sessionAdjustmentSchema });
const FIELD_NAMES = ["adjustment"] as const;
const FALLBACK_ERROR_MESSAGE = "Não foi possível preparar o pedido. Tente de novo.";
const UPLOADS_RUNNING_MESSAGE = "Aguarde o envio dos vídeos.";
const ADJUSTMENT_EXAMPLES: Partial<Record<EditFormat, string>> = {
    ranking: "Ex.: use o Ranking V2, em preto e branco.",
    "this-or-that": "Ex.: use as respostas Viraliza e Vende.",
    "split-screen": "Ex.: mostre o print quando eu citar os resultados.",
};
// While the request cannot start, the dropzone holds the one primary action.
const SUBMIT_VARIANTS = { ready: "default", waiting: "outline" } as const;

function toReadiness(canStart: boolean): keyof typeof SUBMIT_VARIANTS {
    if (canStart === true) {
        return "ready";
    }

    return "waiting";
}

function describeReadiness(videoCount: number, uploadsRunning: number): string {
    if (uploadsRunning > 0) {
        return UPLOADS_RUNNING_MESSAGE;
    }

    if (videoCount === 0) {
        return EMPTY_SESSION_MESSAGE;
    }

    return "Depois, copie o pedido e envie no seu editor.";
}

export function SessionRequestForm({
    session,
    uploadsRunning,
    isUploadingAsset,
    contextFiles,
}: {
    session: EditWorkspace;
    uploadsRunning: number;
    isUploadingAsset: boolean;
    contextFiles: ReactNode;
}): ReactNode {
    const queryClient = useQueryClient();
    const track = useTrackPromise();
    // A raw video that failed can never be edited, so it does not make the request worth sending.
    const videoCount = session.videos.filter((video) => video.hasFailed === false).length;
    const hasPendingAssets = session.assets.some((asset) => asset.status === "pending");
    const canStart =
        videoCount > 0 &&
        uploadsRunning === 0 &&
        isUploadingAsset === false &&
        hasPendingAssets === false;
    const startHintRef = useRef<HTMLParagraphElement>(null);
    const hasRoomForAdjustment = session.notes.length < MAX_SESSION_NOTES;
    const start = useMutation({
        mutationFn: async (adjustment: string) =>
            await queueMyEditSession({ data: { sessionId: session.id, adjustment } }),
        onSuccess: () => invalidateEditSessionQueries(queryClient),
    });
    const form = useForm({
        defaultValues: { adjustment: "" },
        validationLogic: FORM_VALIDATION_LOGIC,
        validators: { onDynamic: FORM_SCHEMA },
        onSubmitInvalid: ({ formApi }) => focusFirstInvalidField(FIELD_NAMES, formApi),
        onSubmit: ({ value }): void => start.mutate(value.adjustment),
    });
    const save = useMutation({
        mutationFn: (body: string) =>
            addNoteToMyEditSession({ data: { sessionId: session.id, body } }),
        onSuccess: async () => {
            form.reset();
            await invalidateEditSessionQueries(queryClient);
        },
    });
    const adjustment = useStore(form.store, (state) => state.values.adjustment);
    useUnsavedChangesGuard(useStore(form.store, (state) => state.isDirty));

    return (
        <form
            method="post"
            noValidate
            className="grid gap-5"
            onSubmit={(event) => {
                event.preventDefault();

                if (canStart === false) {
                    startHintRef.current?.focus();
                    return;
                }

                if (start.isPending === false && save.isPending === false) {
                    track(submitFormOnce(form));
                }
            }}
        >
            <h2 id="session-actions" className="text-lg leading-tight font-bold">
                Enviar para o seu editor
            </h2>
            {hasRoomForAdjustment && (
                <form.Field name="adjustment">
                    {(field) => (
                        <div className="grid gap-2">
                            <TextAreaField
                                id="adjustment"
                                label="Ajuste para o formato (opcional)"
                                placeholder={
                                    ADJUSTMENT_EXAMPLES[session.format] ??
                                    "Ex.: mantenha a pausa antes da última frase."
                                }
                                className="min-h-28 bg-background"
                                maxLength={MAX_SESSION_NOTE_LENGTH}
                                readOnly={start.isPending || save.isPending}
                                value={field.state.value}
                                onBlur={validateOnBlur(field.handleBlur)}
                                onValueChange={field.handleChange}
                                errors={fieldMessages(field.state, FORM_SCHEMA.shape.adjustment)}
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="lg"
                                className="justify-self-start"
                                disabled={adjustment.trim().length === 0 || start.isPending}
                                isLoading={save.isPending}
                                onClick={() => save.mutate(adjustment)}
                            >
                                Salvar ajuste
                            </Button>
                        </div>
                    )}
                </form.Field>
            )}
            <SessionAdjustments notes={session.formatNotes} />
            {contextFiles}
            {save.isError && (
                <FormAlert
                    message={toErrorMessage(
                        save.error,
                        "Não foi possível salvar o ajuste. Tente de novo.",
                    )}
                />
            )}
            {start.isError && (
                <FormAlert message={toErrorMessage(start.error, FALLBACK_ERROR_MESSAGE)} />
            )}
            <div className="grid gap-2">
                <Button
                    type="submit"
                    size="lg"
                    variant={SUBMIT_VARIANTS[toReadiness(canStart)]}
                    className="h-auto min-h-11 py-2 text-center leading-snug whitespace-normal"
                    aria-describedby="session-start-hint"
                    disabled={save.isPending}
                    isLoading={start.isPending}
                    loadingLabel="Preparando pedido…"
                >
                    {EDIT_SESSION_REQUEST_LABEL}
                    <ArrowRightIcon aria-hidden="true" />
                </Button>
                <p
                    ref={startHintRef}
                    id="session-start-hint"
                    role="status"
                    tabIndex={-1}
                    className="rounded-sm text-xs text-pretty text-muted-foreground outline-none focus-visible:ring-4 focus-visible:ring-ring"
                >
                    {(isUploadingAsset || hasPendingAssets) && "Aguarde os arquivos de contexto."}
                    {isUploadingAsset === false &&
                        hasPendingAssets === false &&
                        describeReadiness(videoCount, uploadsRunning)}
                </p>
            </div>
        </form>
    );
}
