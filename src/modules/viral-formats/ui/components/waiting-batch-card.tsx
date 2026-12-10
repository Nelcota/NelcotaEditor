import FilmIcon from "~icons/lucide/film";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { EditBatch } from "#/modules/viral-formats/model/edit-history";
import { toFormatName } from "#/modules/viral-formats/model/edit-session";
import type { EditSessionStage } from "#/modules/viral-formats/model/edit-session-stage";
import { EditSessionStatusBadge } from "#/modules/viral-formats/ui/components/edit-session-status-badge";
import { Button } from "#/shared/ui/button";
import { pluralize } from "#/shared/ui/pluralize";

/** More frames than this overflow the card. */
const MAX_SHOWN_COVERS = 4;

interface BatchAction {
    label: string;
    variant: "default" | "outline";
}

/** Sending the request is the person's one real next step, so only it gets the ink button. */
const ACTIONS: Readonly<Partial<Record<EditSessionStage, BatchAction>>> = {
    draft: { label: "Continuar o lote", variant: "outline" },
    send: { label: "Enviar pedido no seu editor", variant: "default" },
    attention: { label: "Ver o que houve", variant: "outline" },
    received: { label: "Abrir lote", variant: "outline" },
};

const FALLBACK_ACTION: BatchAction = { label: "Abrir lote", variant: "outline" };

function BatchFrames({ batch }: { batch: EditBatch }): ReactNode {
    return (
        <span className="flex -space-x-5">
            {batch.covers.slice(0, MAX_SHOWN_COVERS).map((cover) => (
                <span
                    key={cover.videoId}
                    className="grid aspect-format-cover w-12 place-items-center overflow-hidden rounded-md border-2 border-background bg-secondary"
                >
                    {cover.thumbnailUrl !== null && (
                        <img
                            src={cover.thumbnailUrl}
                            alt=""
                            width={48}
                            height={85}
                            loading="lazy"
                            className="size-full object-cover"
                        />
                    )}
                    {cover.thumbnailUrl === null && (
                        <FilmIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                    )}
                </span>
            ))}
        </span>
    );
}

/** A batch with no edits to show yet, sized like a shelf item, with the step that moves it on. */
export function WaitingBatchCard({ batch }: { batch: EditBatch }): ReactNode {
    const action = ACTIONS[batch.stage] ?? FALLBACK_ACTION;
    const videoLabel = `${String(batch.videoCount)} ${pluralize(batch.videoCount, "vídeo bruto", "vídeos brutos")}`;

    return (
        <li className="grid w-64 shrink-0 snap-start content-start gap-3 rounded-md border border-card-border bg-card p-4">
            {batch.covers.length > 0 && <BatchFrames batch={batch} />}
            <div className="grid gap-1">
                <p className="text-sm font-semibold [overflow-wrap:anywhere]">{batch.title}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                    {toFormatName(batch.format)} · {videoLabel}
                </p>
            </div>
            <span className="justify-self-start">
                <EditSessionStatusBadge stage={batch.stage} />
            </span>
            <Button asChild size="sm" variant={action.variant} className="justify-self-start">
                <Link
                    to="/edits/$sessionId"
                    params={{ sessionId: batch.workspaceId }}
                    search={{ batch: batch.id }}
                >
                    {action.label}
                </Link>
            </Button>
        </li>
    );
}
