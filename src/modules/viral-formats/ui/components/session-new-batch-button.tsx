import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useHydrated, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { NewBatchFormat } from "#/modules/viral-formats/model/edit-session";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import { createMyEditSession } from "#/modules/viral-formats/server/edit-session-functions";
import { Button } from "#/shared/ui/button";
import { FormAlert } from "#/shared/ui/form-alert";
import { toErrorMessage } from "#/shared/ui/to-error-message";

export function SessionNewBatchButton(props: {
    workspaceId: string;
    /** Retired formats keep their older batches but open no new one. */
    format: NewBatchFormat;
}): ReactNode {
    const { workspaceId, format } = props;
    const isHydrated = useHydrated();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const start = useMutation({
        mutationFn: () => createMyEditSession({ data: { format } }),
        onSuccess: async () => {
            await invalidateEditSessionQueries(queryClient);
            await navigate({
                to: "/edits/$sessionId",
                params: { sessionId: workspaceId },
                search: {},
            });
        },
    });

    return (
        <div className="grid gap-2">
            <Button
                type="button"
                variant="outline"
                disabled={isHydrated === false}
                isLoading={start.isPending}
                onClick={() => start.mutate()}
            >
                Adicionar novo lote
            </Button>
            {start.isError && (
                <FormAlert
                    message={toErrorMessage(
                        start.error,
                        "Não foi possível abrir um novo lote. Tente de novo.",
                    )}
                />
            )}
        </div>
    );
}
