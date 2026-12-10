import { Link } from "@tanstack/react-router";
import { useId } from "react";
import type { ReactNode } from "react";
import type { EditBatch } from "#/modules/viral-formats/model/edit-history";
import type { EditSessionStage } from "#/modules/viral-formats/model/edit-session-stage";
import { EditSessionStatusBadge } from "#/modules/viral-formats/ui/components/edit-session-status-badge";
import { Button } from "#/shared/ui/button";
import { pluralize } from "#/shared/ui/pluralize";

interface BatchAction {
    label: string;
    variant: "default" | "outline";
}

/** Sending the request is the person's one real next step, so only it gets the ink button. */
const ACTIONS: Readonly<Partial<Record<EditSessionStage, BatchAction>>> = {
    draft: { label: "Continuar o lote", variant: "outline" },
    send: { label: "Ver pedido", variant: "default" },
    received: { label: "Acompanhar", variant: "outline" },
    editing: { label: "Acompanhar", variant: "outline" },
    attention: { label: "Ver o que houve", variant: "outline" },
};

const FALLBACK_ACTION: BatchAction = { label: "Abrir lote", variant: "outline" };

function OpenBatchRow({ batch }: { batch: EditBatch }): ReactNode {
    const action = ACTIONS[batch.stage] ?? FALLBACK_ACTION;
    const videoLabel = `${String(batch.videoCount)} ${pluralize(batch.videoCount, "vídeo bruto", "vídeos brutos")}`;

    return (
        <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
            <div className="grid min-w-0 gap-0.5">
                <p className="text-sm font-semibold [overflow-wrap:anywhere]">{batch.title}</p>
                <p className="text-xs text-muted-foreground tabular-nums">{videoLabel}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <EditSessionStatusBadge stage={batch.stage} />
                <Button asChild size="sm" variant={action.variant}>
                    <Link
                        to="/edits/$sessionId"
                        params={{ sessionId: batch.workspaceId }}
                        search={{ batch: batch.id }}
                    >
                        {action.label}
                    </Link>
                </Button>
            </div>
        </li>
    );
}

/** Batches with no edit in the list yet, each with the step that moves it on. */
export function OpenBatchList({ batches }: { batches: ReadonlyArray<EditBatch> }): ReactNode {
    const headingId = useId();

    return (
        <section aria-labelledby={headingId} className="grid gap-3">
            <h2 id={headingId} className="flex items-baseline gap-2 text-lg font-bold">
                Lotes abertos
                <span className="text-sm font-medium text-muted-foreground tabular-nums">
                    {batches.length}
                </span>
            </h2>
            <ul className="divide-y divide-card-border rounded-md border border-card-border">
                {batches.map((batch) => (
                    <OpenBatchRow key={batch.id} batch={batch} />
                ))}
            </ul>
        </section>
    );
}
