import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import { retryMySessionEdit } from "#/modules/viral-formats/server/edit-session-functions";
import { Button } from "#/shared/ui/button";
import { FormAlert } from "#/shared/ui/form-alert";
import { toErrorMessage } from "#/shared/ui/to-error-message";

const DEFAULT_FAILURE_MESSAGE = "Não foi possível montar o vídeo.";
const RETRY_FAILED_MESSAGE =
    "Não foi possível tentar de novo. Atualize a página e tente novamente.";

export function RetrySessionEditButton({
    editId,
    title,
    errorMessage,
    onQueued,
}: {
    editId: string;
    title: string;
    /** Why the last render failed, as saved on the edit. */
    errorMessage: string | null;
    /** Where the retry is announced on top of the list refreshing; Minhas edições needs nothing more. */
    onQueued?: () => void;
}): ReactNode {
    const queryClient = useQueryClient();
    const retry = useMutation({
        mutationFn: async (): Promise<boolean> => await retryMySessionEdit({ data: { editId } }),
        onSuccess: async (wasQueued) => {
            if (wasQueued && onQueued !== undefined) {
                onQueued();
            }

            await invalidateEditSessionQueries(queryClient);
        },
    });

    return (
        <div className="grid justify-items-start gap-2">
            <p className="text-meta text-destructive">{errorMessage ?? DEFAULT_FAILURE_MESSAGE}</p>
            <Button
                type="button"
                variant="outline"
                aria-label={`Tentar de novo: ${title}`}
                isLoading={retry.isPending}
                loadingLabel="Colocando na fila…"
                onClick={() => retry.mutate()}
            >
                Tentar de novo
            </Button>
            {retry.isError && (
                <FormAlert message={toErrorMessage(retry.error, RETRY_FAILED_MESSAGE)} />
            )}
            {retry.data === false && <FormAlert message={RETRY_FAILED_MESSAGE} />}
        </div>
    );
}
