import ChevronDownIcon from "~icons/lucide/chevron-down";
import FilmIcon from "~icons/lucide/film";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { BatchCover, EditBatch } from "#/modules/viral-formats/model/edit-history";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import { EditFileLinks } from "#/modules/viral-formats/ui/components/edit-file-links";
import { EditSessionStatusBadge } from "#/modules/viral-formats/ui/components/edit-session-status-badge";
import { EditStatusBadge } from "#/modules/viral-formats/ui/components/edit-status-badge";

function EditLine({ edit }: { edit: EditView }): ReactNode {
    return (
        <li className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
            <div className="grid min-w-0 gap-1">
                <p className="font-semibold [overflow-wrap:anywhere]">{edit.title}</p>
                {edit.errorMessage !== null && (
                    <p className="text-meta text-destructive">{edit.errorMessage}</p>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <EditStatusBadge status={edit.status} />
                {edit.status === "done" && <EditFileLinks editId={edit.id} />}
            </div>
        </li>
    );
}

/** More frames than this make the card taller than the list it sits in. */
const MAX_SHOWN_COVERS = 6;

/** The batch's raw videos as frames, so the person recognizes the batch before opening it. */
function BatchCovers({ covers }: { covers: ReadonlyArray<BatchCover> }): ReactNode {
    const shownCovers = covers.slice(0, MAX_SHOWN_COVERS);
    const hiddenCount = covers.length - shownCovers.length;

    if (covers.length === 0) {
        return null;
    }

    return (
        <span className="flex flex-wrap items-center gap-2">
            {shownCovers.map((cover) => (
                <span
                    key={cover.videoId}
                    className="grid aspect-clip-card w-14 place-items-center overflow-hidden rounded-lg bg-secondary opacity-90 transition-opacity group-hover/open:opacity-100"
                >
                    {cover.thumbnailUrl !== null && (
                        <img
                            src={cover.thumbnailUrl}
                            alt=""
                            width={56}
                            height={87}
                            loading="lazy"
                            className="size-full object-cover"
                        />
                    )}
                    {cover.thumbnailUrl === null && (
                        <FilmIcon aria-hidden="true" className="size-5 text-muted-foreground" />
                    )}
                </span>
            ))}
            {hiddenCount > 0 && (
                <span className="text-meta font-semibold text-muted-foreground tabular-nums">
                    +{hiddenCount}
                </span>
            )}
        </span>
    );
}

/** Before Claude has the batch only the raw videos count; after, how many came back edited. */
function BatchProgress({ batch }: { batch: EditBatch }): ReactNode {
    const doneCount = batch.edits.filter((edit) => edit.status === "done").length;

    if (batch.stage === "draft" || batch.stage === "send" || batch.videoCount === 0) {
        return (
            <span className="text-meta text-muted-foreground tabular-nums">
                {batch.videoCount} {batch.videoCount === 1 && "vídeo"}
                {batch.videoCount !== 1 && "vídeos"}
            </span>
        );
    }

    return (
        <span className="flex items-center gap-2 text-meta text-muted-foreground tabular-nums">
            <progress
                value={doneCount}
                max={batch.videoCount}
                aria-hidden="true"
                className="h-1.5 w-16 overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary-solid [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary-solid"
            />
            {doneCount} de {batch.videoCount} prontos
        </span>
    );
}

/** A batch that opens on its edited videos; a finished one starts closed to keep the list short. */
export function EditBatchCard({ batch }: { batch: EditBatch }): ReactNode {
    const batchEdits = batch.edits;

    return (
        <details
            open={batch.stage !== "ready"}
            className="group rounded-2xl border border-card-border bg-card"
        >
            <summary className="grid min-h-11 list-none gap-2 rounded-2xl p-4 outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-4 [&::-webkit-details-marker]:hidden">
                <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 font-bold">
                    {batch.title}
                    <EditSessionStatusBadge stage={batch.stage} />
                </span>
                <BatchProgress batch={batch} />
                <ChevronDownIcon
                    aria-hidden="true"
                    className="size-4 text-muted-foreground group-open:rotate-180 max-sm:hidden motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out"
                />
            </summary>
            <div className="grid gap-1 border-t border-card-border px-4 pb-3">
                {batchEdits.length > 0 && (
                    <ul className="divide-y divide-card-border">
                        {batchEdits.map((edit) => (
                            <EditLine key={edit.id} edit={edit} />
                        ))}
                    </ul>
                )}
                {batchEdits.length === 0 && (
                    <p className="pt-3 text-meta text-muted-foreground">
                        Nenhum vídeo editado ainda.
                    </p>
                )}
                <Link
                    to="/edits/$sessionId"
                    params={{ sessionId: batch.workspaceId }}
                    search={{ batch: batch.id }}
                    aria-label={`Abrir o lote ${batch.title}`}
                    className="group/open grid justify-self-start gap-2 rounded-xl py-2 outline-none focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99"
                >
                    <BatchCovers covers={batch.covers} />
                    <span className="text-sm font-semibold underline decoration-primary-ink/40 underline-offset-4 group-hover/open:decoration-primary-ink">
                        Abrir lote
                    </span>
                </Link>
            </div>
        </details>
    );
}
