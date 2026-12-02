import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { myEditsQueryOptions } from "#/modules/viral-formats/model/edit-queries";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import { retryMySessionEdit } from "#/modules/viral-formats/server/edit-session-functions";
import { Button } from "#/shared/ui/button";
import { FormAlert } from "#/shared/ui/form-alert";

export function RetrySessionEditButton({
    editId,
    title,
    onQueued,
}: {
    editId: string;
    title: string;
    onQueued: () => void;
}): ReactNode {
    const queryClient = useQueryClient();
    const retry = useMutation({
        mutationFn: async (): Promise<boolean> => await retryMySessionEdit({ data: { editId } }),
        onSuccess: async (wasQueued) => {
            if (wasQueued) {
                onQueued();
            }

            await Promise.all([
                invalidateEditSessionQueries(queryClient),
                queryClient.invalidateQueries({ queryKey: myEditsQueryOptions().queryKey }),
            ]);
        },
    });

    return (
        <div className="grid justify-items-start gap-2">
            <p className="text-meta text-destructive">Não foi possível montar o vídeo.</p>
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11"
                aria-label={`Tentar de novo: ${title}`}
                isLoading={retry.isPending}
                loadingLabel="Colocando na fila…"
                onClick={() => retry.mutate()}
            >
                Tentar de novo
            </Button>
            {(retry.isError || retry.data === false) && (
                <FormAlert message="Não foi possível tentar de novo. Atualize a página e tente novamente." />
            )}
        </div>
    );
}
