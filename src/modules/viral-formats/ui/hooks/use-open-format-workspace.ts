import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import type { NewBatchFormat } from "#/modules/viral-formats/model/edit-session";
import { openMyEditWorkspace } from "#/modules/viral-formats/server/edit-session-functions";

/** Opens the format's workspace, creating its first batch if needed, and goes to it. */
export function useOpenFormatWorkspace(
    format: NewBatchFormat,
): UseMutationResult<void, Error, void> {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: async () => {
            const { sessionId } = await openMyEditWorkspace({ data: { format } });
            await invalidateEditSessionQueries(queryClient);
            await navigate({ to: "/edits/$sessionId", params: { sessionId } });
        },
    });
}
