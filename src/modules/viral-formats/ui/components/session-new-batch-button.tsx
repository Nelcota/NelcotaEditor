import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useHydrated, useNavigate } from "@tanstack/react-router";
import PlusIcon from "~icons/lucide/plus";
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
                className="h-auto min-h-11 max-w-full whitespace-normal @max-3xs/actions:has-[>svg]:px-1"
                aria-label="Adicionar novo lote"
                disabled={isHydrated === false}
                isLoading={start.isPending}
                onClick={() => start.mutate()}
            >
                <PlusIcon aria-hidden="true" className="hidden @max-3xs/actions:block" />
                <span className="@max-3xs/actions:first-letter:uppercase">
                    <span className="@max-3xs/actions:sr-only">Adicionar </span>novo lote
                </span>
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
