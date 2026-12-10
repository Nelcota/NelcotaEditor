import { useState } from "react";
import type { ReactNode } from "react";
import type { EditHistory } from "#/modules/viral-formats/model/edit-history";
import { toEditShelves } from "#/modules/viral-formats/model/edit-shelves";
import type { EditShelves, ShelfEdit } from "#/modules/viral-formats/model/edit-shelves";
import { EditPoster } from "#/modules/viral-formats/ui/components/edit-poster";
import { EditPreviewDialog } from "#/modules/viral-formats/ui/components/edit-preview-dialog";
import { EditShelf } from "#/modules/viral-formats/ui/components/edit-shelf";
import { WaitingBatchCard } from "#/modules/viral-formats/ui/components/waiting-batch-card";

interface PosterShelfProps {
    title: string;
    items: ReadonlyArray<ShelfEdit>;
    onOpen: (item: ShelfEdit) => void;
}

function PosterShelf({ title, items, onOpen }: PosterShelfProps): ReactNode {
    if (items.length === 0) {
        return null;
    }

    return (
        <EditShelf title={title} count={items.length}>
            {items.map((item) => (
                <EditPoster key={item.edit.id} item={item} onOpen={onOpen} />
            ))}
        </EditShelf>
    );
}

/** Looked up on every render, so a dialog left open follows the edit as the list refreshes. */
function findOpenItem(shelves: EditShelves, editId: string | null): ShelfEdit | null {
    if (editId === null) {
        return null;
    }

    const items = [...shelves.ready, ...shelves.editing, ...shelves.attention];

    return items.find((item) => item.edit.id === editId) ?? null;
}

/**
 * Minhas edições as shelves: what waits on the person first, then the finished edits, the ones
 * in progress and the ones that failed. Each poster opens the edit in a dialog.
 */
export function EditShelfList({ history }: { history: EditHistory }): ReactNode {
    const [openEditId, setOpenEditId] = useState<string | null>(null);
    const shelves = toEditShelves(history);
    const { waitingBatches, startingBatches, editing } = shelves;
    const inProgressCount = startingBatches.length + editing.length;

    function openItem(item: ShelfEdit): void {
        setOpenEditId(item.edit.id);
    }

    return (
        <div className="grid gap-8">
            {waitingBatches.length > 0 && (
                <EditShelf title="Esperando você" count={waitingBatches.length}>
                    {waitingBatches.map((batch) => (
                        <WaitingBatchCard key={batch.id} batch={batch} />
                    ))}
                </EditShelf>
            )}
            <PosterShelf title="Prontos para baixar" items={shelves.ready} onOpen={openItem} />
            {inProgressCount > 0 && (
                <EditShelf title="Editando agora" count={inProgressCount}>
                    {startingBatches.map((batch) => (
                        <WaitingBatchCard key={batch.id} batch={batch} />
                    ))}
                    {editing.map((item) => (
                        <EditPoster key={item.edit.id} item={item} onOpen={openItem} />
                    ))}
                </EditShelf>
            )}
            <PosterShelf title="Precisa de atenção" items={shelves.attention} onOpen={openItem} />
            <EditPreviewDialog
                item={findOpenItem(shelves, openEditId)}
                onClose={() => setOpenEditId(null)}
            />
        </div>
    );
}
