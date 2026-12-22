import DownloadIcon from "~icons/lucide/download";
import FilmIcon from "~icons/lucide/film";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import type { ReactNode, Ref } from "react";
import { toEditSource } from "#/modules/viral-formats/model/edit-library";
import type { LibraryEdit } from "#/modules/viral-formats/model/edit-library";
import { toEditFileUrl } from "#/modules/viral-formats/model/edit-view";
import { EditStatusBadge } from "#/modules/viral-formats/ui/components/edit-status-badge";
import { Button } from "#/shared/ui/button";
import { formatShortDate } from "#/shared/ui/format";

function RowThumbnail({ thumbnailUrl }: { thumbnailUrl: string | null }): ReactNode {
    return (
        <span className="grid aspect-format-cover w-9 place-items-center overflow-hidden rounded-md bg-stage">
            {thumbnailUrl !== null && (
                <img
                    src={thumbnailUrl}
                    alt=""
                    width={36}
                    height={64}
                    loading="lazy"
                    className="size-full object-cover"
                />
            )}
            {thumbnailUrl === null && (
                <FilmIcon aria-hidden="true" className="size-4 text-muted-foreground" />
            )}
        </span>
    );
}

/** Under the title: where an unfinished edit stands, then its batch and the day it came back. */
function RowDetails({ item }: { item: LibraryEdit }): ReactNode {
    const edit = item.edit;

    return (
        <span className="flex min-w-0 items-center gap-2">
            {edit.status !== "done" && <EditStatusBadge status={edit.status} />}
            <span className="truncate text-xs text-muted-foreground tabular-nums">
                {toEditSource(item)} · {formatShortDate(edit.createdAt)}
            </span>
        </span>
    );
}

/** Saving a finished edit takes one click from the list; other rows keep the column's width. */
function RowDownload({ item }: { item: LibraryEdit }): ReactNode {
    const edit = item.edit;

    if (edit.status !== "done") {
        return <span aria-hidden="true" className="size-8 pointer-coarse:size-11" />;
    }

    return (
        <Button asChild variant="ghost" size="icon-sm" className="relative">
            <a
                href={`${toEditFileUrl(edit.id)}?download=1`}
                download
                aria-label={`Baixar ${edit.title}`}
            >
                <DownloadIcon aria-hidden="true" />
            </a>
        </Button>
    );
}

function LibraryRow({ item, isShown }: { item: LibraryEdit; isShown: boolean }): ReactNode {
    const edit = item.edit;

    return (
        <li
            data-shown={isShown}
            className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md p-2 hover:bg-secondary motion-safe:has-[[data-edit-id]:active]:scale-99 @3xl:data-[shown=true]:bg-secondary @3xl:data-[shown=true]:ring-1 @3xl:data-[shown=true]:ring-card-border"
        >
            <RowThumbnail thumbnailUrl={item.thumbnailUrl} />
            <span className="grid min-w-0 gap-1">
                <Link
                    to="/edits"
                    search={{ edit: edit.id }}
                    resetScroll={false}
                    data-edit-id={edit.id}
                    title={edit.title}
                    className="truncate text-sm font-semibold outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-4 focus-visible:after:ring-ring"
                >
                    {edit.title}
                </Link>
                <RowDetails item={item} />
            </span>
            <RowDownload item={item} />
        </li>
    );
}

interface EditLibraryListProps {
    edits: ReadonlyArray<LibraryEdit>;
    shownEditId: string | null;
    listRef: Ref<HTMLElement>;
}

/** Every edit, newest first; a row opens it in the player beside the list. */
export function EditLibraryList({ edits, shownEditId, listRef }: EditLibraryListProps): ReactNode {
    const headingId = useId();

    return (
        <section ref={listRef} aria-labelledby={headingId} className="grid content-start gap-3">
            <h2 id={headingId} className="flex items-baseline gap-2 text-lg font-bold">
                Edições
                <span className="text-sm font-medium text-muted-foreground tabular-nums">
                    {edits.length}
                </span>
            </h2>
            <ul className="grid grid-cols-1 gap-1">
                {edits.map((item) => (
                    <LibraryRow
                        key={item.edit.id}
                        item={item}
                        isShown={item.edit.id === shownEditId}
                    />
                ))}
            </ul>
        </section>
    );
}
