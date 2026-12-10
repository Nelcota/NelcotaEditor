import DownloadIcon from "~icons/lucide/download";
import FilmIcon from "~icons/lucide/film";
import PlayIcon from "~icons/lucide/play";
import type { ReactNode } from "react";
import type { ShelfEdit } from "#/modules/viral-formats/model/edit-shelves";
import { toEditFileUrl } from "#/modules/viral-formats/model/edit-view";
import { EditStatusBadge } from "#/modules/viral-formats/ui/components/edit-status-badge";
import { cn } from "#/shared/ui/cn";

const LOOSE_EDIT_CAPTION = "Feita direto no seu editor";

function PosterFrame({ item }: { item: ShelfEdit }): ReactNode {
    const { edit, posterUrl } = item;
    const isDone = edit.status === "done";

    return (
        <div className="relative grid aspect-format-cover place-items-center overflow-hidden rounded-md bg-stage ring-1 ring-card-border transition-[box-shadow] group-hover/poster:ring-foreground/40 group-focus-within/poster:ring-2 group-focus-within/poster:ring-ring">
            {posterUrl !== null && (
                <img
                    src={posterUrl}
                    alt=""
                    width={160}
                    height={284}
                    loading="lazy"
                    className={cn(
                        "absolute inset-0 size-full object-cover",
                        isDone === false && "opacity-40",
                    )}
                />
            )}
            {posterUrl === null && (
                <FilmIcon aria-hidden="true" className="size-6 text-muted-foreground" />
            )}
            {isDone === false && (
                <span className="absolute bottom-2 left-2">
                    <EditStatusBadge status={edit.status} />
                </span>
            )}
            {isDone && (
                <span
                    aria-hidden="true"
                    className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-150 ease-out group-hover/poster:opacity-100 group-focus-within/poster:opacity-100"
                >
                    <span className="grid size-12 place-items-center rounded-full bg-black/70 text-white">
                        <PlayIcon className="size-5 translate-x-px" />
                    </span>
                </span>
            )}
        </div>
    );
}

interface EditPosterProps {
    item: ShelfEdit;
    onOpen: (item: ShelfEdit) => void;
}

/**
 * An edit at its 9:16 shape. The whole poster opens it; a finished one also shows a download
 * button on hover or focus (always on touch), so the shelf stays calm until pointed at.
 */
export function EditPoster({ item, onOpen }: EditPosterProps): ReactNode {
    const { edit, batch } = item;

    return (
        <li className="group/poster relative grid w-40 shrink-0 snap-start content-start gap-2">
            <PosterFrame item={item} />
            <button
                type="button"
                onClick={() => onOpen(item)}
                className="grid gap-0.5 text-start outline-none after:absolute after:inset-0 after:rounded-md motion-safe:active:scale-99"
            >
                <span
                    title={edit.title}
                    className="line-clamp-2 text-meta font-semibold [overflow-wrap:anywhere]"
                >
                    {edit.title}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                    {batch?.title ?? LOOSE_EDIT_CAPTION}
                </span>
            </button>
            {edit.status === "done" && (
                <a
                    href={`${toEditFileUrl(edit.id)}?download=1`}
                    download
                    aria-label={`Baixar ${edit.title}`}
                    className="absolute top-2 right-2 grid size-9 place-items-center rounded-lg bg-black/70 text-white opacity-0 outline-none transition-opacity duration-150 ease-out group-hover/poster:opacity-100 group-focus-within/poster:opacity-100 hover:bg-black/90 focus-visible:ring-4 focus-visible:ring-ring pointer-coarse:opacity-100"
                >
                    <DownloadIcon aria-hidden="true" className="size-4" />
                </a>
            )}
        </li>
    );
}
