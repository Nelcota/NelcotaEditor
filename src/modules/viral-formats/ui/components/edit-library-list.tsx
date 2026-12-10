import FilmIcon from "~icons/lucide/film";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import type { ReactNode, Ref } from "react";
import { toEditSource } from "#/modules/viral-formats/model/edit-library";
import type { LibraryEdit } from "#/modules/viral-formats/model/edit-library";
import { EditStatusBadge } from "#/modules/viral-formats/ui/components/edit-status-badge";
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

/** A finished edit says when it came back; any other says where it stands. */
function RowState({ item }: { item: LibraryEdit }): ReactNode {
    const edit = item.edit;

    if (edit.status === "done") {
        return (
            <span className="text-xs text-muted-foreground tabular-nums">
                {formatShortDate(edit.createdAt)}
            </span>
        );
    }

    return <EditStatusBadge status={edit.status} />;
}

function LibraryRow({ item, isShown }: { item: LibraryEdit; isShown: boolean }): ReactNode {
    const edit = item.edit;
    const source = toEditSource(item);

    return (
        <li>
            <Link
                to="/edits"
                search={{ edit: edit.id }}
                resetScroll={false}
                data-edit-id={edit.id}
                data-shown={isShown}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md p-2 outline-none hover:bg-secondary focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99 @3xl:data-[shown=true]:bg-secondary @3xl:data-[shown=true]:ring-1 @3xl:data-[shown=true]:ring-card-border"
            >
                <RowThumbnail thumbnailUrl={item.thumbnailUrl} />
                <span className="grid min-w-0 gap-0.5">
                    <span title={edit.title} className="truncate text-sm font-semibold">
                        {edit.title}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">{source}</span>
                </span>
                <RowState item={item} />
            </Link>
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
            <ul className="-mx-2 grid gap-1">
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
