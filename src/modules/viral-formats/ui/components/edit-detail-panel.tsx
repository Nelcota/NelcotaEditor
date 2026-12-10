import ArrowLeftIcon from "~icons/lucide/arrow-left";
import FilmIcon from "~icons/lucide/film";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import type { ReactNode, Ref } from "react";
import { toEditSource } from "#/modules/viral-formats/model/edit-library";
import type { LibraryEdit } from "#/modules/viral-formats/model/edit-library";
import { toEditFileUrl, toSessionArchiveUrl } from "#/modules/viral-formats/model/edit-view";
import { EditActionsMenu } from "#/modules/viral-formats/ui/components/edit-actions-menu";
import { EditStatusBadge } from "#/modules/viral-formats/ui/components/edit-status-badge";
import { RetrySessionEditButton } from "#/modules/viral-formats/ui/components/retry-session-edit-button";
import { Button } from "#/shared/ui/button";
import { DownloadLink } from "#/shared/ui/download-link";
import { formatDateTime } from "#/shared/ui/format";
import {
    CLIP_FRAME_CLASS,
    VerticalClipPlayer,
} from "#/shared/ui/media-player/vertical-clip-player";
import { cn } from "#/shared/ui/cn";

const PLAYER_WIDTH_CLASS = "max-w-72";
const DEFAULT_FAILURE_MESSAGE = "Não foi possível montar o vídeo.";

function OpenBatchLink({ item }: { item: LibraryEdit }): ReactNode {
    const batch = item.batch;

    if (batch === null) {
        return null;
    }

    return (
        <Button asChild variant="outline">
            <Link
                to="/edits/$sessionId"
                params={{ sessionId: batch.workspaceId }}
                search={{ batch: batch.id }}
            >
                Abrir lote
            </Link>
        </Button>
    );
}

/** One zip for the whole batch, once more than this edit is ready; a single one is the button beside it. */
function BatchArchiveLink({ item }: { item: LibraryEdit }): ReactNode {
    const batch = item.batch;

    if (batch === null) {
        return null;
    }

    const doneCount = batch.edits.filter((edit) => edit.status === "done").length;

    if (doneCount < 2) {
        return null;
    }

    return (
        <DownloadLink
            href={toSessionArchiveUrl(batch.id)}
            label={`Baixar as ${String(doneCount)} do lote`}
            emphasis="secondary"
        />
    );
}

function FinishedEdit({ item }: { item: LibraryEdit }): ReactNode {
    const edit = item.edit;
    const fileUrl = toEditFileUrl(edit.id);

    return (
        <>
            <VerticalClipPlayer
                key={edit.id}
                label={`Edição: ${edit.title}`}
                fileUrl={fileUrl}
                posterUrl={item.thumbnailUrl ?? undefined}
                frameClassName={PLAYER_WIDTH_CLASS}
            />
            <div className="flex flex-wrap gap-3">
                <DownloadLink href={`${fileUrl}?download=1`} label="Baixar vídeo" />
                <BatchArchiveLink item={item} />
                <OpenBatchLink item={item} />
            </div>
        </>
    );
}

/** The raw video's frame, dimmed, holds the player's place until the edit is ready. */
function PendingFrame({ item }: { item: LibraryEdit }): ReactNode {
    const thumbnailUrl = item.thumbnailUrl;

    return (
        <div
            className={cn(
                CLIP_FRAME_CLASS,
                PLAYER_WIDTH_CLASS,
                "relative grid place-items-center bg-stage",
            )}
        >
            {thumbnailUrl !== null && (
                <img
                    src={thumbnailUrl}
                    alt=""
                    width={288}
                    height={512}
                    className="absolute inset-0 size-full object-cover opacity-30"
                />
            )}
            {thumbnailUrl === null && (
                <FilmIcon aria-hidden="true" className="size-6 text-muted-foreground" />
            )}
        </div>
    );
}

/** A batch edit renders again from here; one made in the chat is asked for again there. */
function FailedEditAction({ item }: { item: LibraryEdit }): ReactNode {
    const edit = item.edit;

    if (item.batch === null) {
        return (
            <p className="max-w-prose text-meta text-destructive">
                {edit.errorMessage ?? DEFAULT_FAILURE_MESSAGE} Peça de novo ao seu editor.
            </p>
        );
    }

    return (
        <RetrySessionEditButton
            editId={edit.id}
            title={edit.title}
            errorMessage={edit.errorMessage}
        />
    );
}

function UnfinishedEdit({ item }: { item: LibraryEdit }): ReactNode {
    const edit = item.edit;

    return (
        <>
            <PendingFrame item={item} />
            <div className="grid justify-items-start gap-3">
                <EditStatusBadge status={edit.status} />
                {edit.status === "failed" && <FailedEditAction item={item} />}
                {edit.status !== "failed" && (
                    <p className="max-w-prose text-meta text-muted-foreground">
                        O vídeo aparece aqui quando ficar pronto.
                    </p>
                )}
                <OpenBatchLink item={item} />
            </div>
        </>
    );
}

/** On a phone the panel takes the list's place, so it carries the way back to it. */
function BackToList(): ReactNode {
    return (
        <Button
            asChild
            variant="ghost"
            className="justify-self-start text-muted-foreground @3xl:hidden"
        >
            <Link to="/edits" search={{}}>
                <ArrowLeftIcon aria-hidden="true" />
                Voltar para a lista
            </Link>
        </Button>
    );
}

interface EditDetailPanelProps {
    item: LibraryEdit;
    headingRef: Ref<HTMLHeadingElement>;
}

/** The edit picked in the list: playing at its real shape once ready, with saving it first. */
export function EditDetailPanel({ item, headingRef }: EditDetailPanelProps): ReactNode {
    const headingId = useId();
    const edit = item.edit;
    const source = toEditSource(item);

    return (
        <section aria-labelledby={headingId} className="grid content-start gap-4">
            <BackToList />
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1">
                <h2
                    id={headingId}
                    ref={headingRef}
                    tabIndex={-1}
                    className="text-lg font-bold text-balance outline-none [overflow-wrap:anywhere]"
                >
                    {edit.title}
                </h2>
                <EditActionsMenu edit={edit} />
                <p className="col-span-2 text-meta text-muted-foreground">
                    {source} · {formatDateTime(edit.createdAt)}
                </p>
            </div>
            {edit.status === "done" && <FinishedEdit item={item} />}
            {edit.status !== "done" && <UnfinishedEdit item={item} />}
        </section>
    );
}
