import type { EditBatch, EditHistory } from "#/modules/viral-formats/model/edit-history";
import type { EditStatus } from "#/modules/viral-formats/model/edit-status";
import type { EditView } from "#/modules/viral-formats/model/edit-view";

/** An edit on a shelf, with the batch it came from and its raw video's frame as the poster. */
export interface ShelfEdit {
    edit: EditView;
    /** Null for an edit Claude made without a batch. */
    batch: EditBatch | null;
    /** Null until the worker took a frame, and always for a loose edit. */
    posterUrl: string | null;
}

export interface EditShelves {
    /** Batches that wait on the person: still being filled, not sent, or every raw video failed. */
    waitingBatches: Array<EditBatch>;
    /** Batches Claude received that have no edit yet. */
    startingBatches: Array<EditBatch>;
    ready: Array<ShelfEdit>;
    editing: Array<ShelfEdit>;
    attention: Array<ShelfEdit>;
}

type EditShelfName = "ready" | "editing" | "attention";

const SHELF_OF_STATUS: Readonly<Record<EditStatus, EditShelfName>> = {
    done: "ready",
    rendering: "editing",
    queued: "editing",
    failed: "attention",
};

function toShelfEdits(history: EditHistory): Array<ShelfEdit> {
    const items: Array<ShelfEdit> = [];

    for (const batch of history.batches) {
        for (const edit of batch.edits) {
            const cover = batch.covers.find((candidate) => candidate.videoId === edit.videoId);
            items.push({ edit, batch, posterUrl: cover?.thumbnailUrl ?? null });
        }
    }

    for (const edit of history.looseEdits) {
        items.push({ edit, batch: null, posterUrl: null });
    }

    return items;
}

function isWaitingOnPerson(batch: EditBatch): boolean {
    if (batch.stage === "draft" || batch.stage === "send") {
        return true;
    }

    // A failed edit already shows the batch on the attention shelf.
    return batch.stage === "attention" && batch.edits.length === 0;
}

/** Minhas edições as shelves: what waits on the person, then the edits by where they stand. */
export function toEditShelves(history: EditHistory): EditShelves {
    const items = toShelfEdits(history).toSorted(
        (first, second) => Date.parse(second.edit.createdAt) - Date.parse(first.edit.createdAt),
    );
    const shelves: EditShelves = {
        waitingBatches: history.batches.filter(isWaitingOnPerson),
        startingBatches: history.batches.filter(
            (batch) => batch.stage === "received" && batch.edits.length === 0,
        ),
        ready: [],
        editing: [],
        attention: [],
    };

    for (const item of items) {
        shelves[SHELF_OF_STATUS[item.edit.status]].push(item);
    }

    return shelves;
}
