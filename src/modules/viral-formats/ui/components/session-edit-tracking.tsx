import type { ReactNode } from "react";
import { countBatchEdits } from "#/modules/viral-formats/model/count-batch-edits";
import type { EditWorkspace } from "#/modules/viral-formats/model/edit-session";
import { toSessionArchiveUrl } from "#/modules/viral-formats/model/edit-view";
import { BatchEditProgress } from "#/modules/viral-formats/ui/components/batch-edit-progress";
import { SessionAdjustments } from "#/modules/viral-formats/ui/components/session-adjustments";
import { DownloadLink } from "#/shared/ui/download-link";

function toArchiveLabel(doneCount: number): string {
    if (doneCount === 1) {
        return "Baixar a edição pronta";
    }

    return `Baixar as ${String(doneCount)} edições prontas`;
}

/** After the editor took the whole batch: how far it got, and every finished edit in one zip. */
export function SessionEditTracking({ session }: { session: EditWorkspace }): ReactNode {
    const counts = countBatchEdits(session);

    if (counts.total === 0) {
        return (
            <div className="grid gap-2">
                <h2 id="session-actions" className="text-lg font-bold">
                    Nenhum vídeo disponível
                </h2>
                <p role="status" className="text-sm text-muted-foreground">
                    Envie os vídeos novamente em um novo lote.
                </p>
            </div>
        );
    }

    return (
        <div className="grid gap-4">
            <h2 id="session-actions" className="text-lg font-bold">
                Acompanhe as edições
            </h2>
            <p className="text-sm text-muted-foreground">
                Conforme ficarem prontas, você pode assistir e baixar cada edição na lista de
                vídeos.
            </p>
            <BatchEditProgress counts={counts} />
            {counts.done > 0 && (
                <DownloadLink
                    href={toSessionArchiveUrl(session.id)}
                    label={toArchiveLabel(counts.done)}
                    className="w-full"
                />
            )}
            <SessionAdjustments notes={session.formatNotes} />
        </div>
    );
}
