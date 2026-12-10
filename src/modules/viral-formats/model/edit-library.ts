import { z } from "zod";
import type { EditBatch, EditHistory } from "#/modules/viral-formats/model/edit-history";
import { toFormatName } from "#/modules/viral-formats/model/edit-session";
import type { EditView } from "#/modules/viral-formats/model/edit-view";

/** The edit picked in the list lives in the URL, so a reload or a shared link keeps it open. */
export const editLibrarySearchSchema = z.object({ edit: z.uuid().optional().catch(undefined) });

/** An edit in the list, with the batch it came from and its raw video's frame as the thumbnail. */
export interface LibraryEdit {
    edit: EditView;
    /** Null for an edit Claude made without a batch. */
    batch: EditBatch | null;
    /** Null until the worker took a frame, and always for a loose edit. */
    thumbnailUrl: string | null;
}

export interface EditLibrary {
    /** Batches with no edit to list yet: being filled, waiting to be sent, received or failed. */
    openBatches: Array<EditBatch>;
    /** Every edit, newest first. */
    edits: Array<LibraryEdit>;
}

function toLibraryEdits(history: EditHistory): Array<LibraryEdit> {
    const items: Array<LibraryEdit> = [];

    for (const batch of history.batches) {
        for (const edit of batch.edits) {
            const cover = batch.covers.find((candidate) => candidate.videoId === edit.videoId);
            items.push({ edit, batch, thumbnailUrl: cover?.thumbnailUrl ?? null });
        }
    }

    for (const edit of history.looseEdits) {
        items.push({ edit, batch: null, thumbnailUrl: null });
    }

    return items;
}

/**
 * Minhas edições as one list of edits, newest first, with the batches that have nothing in it yet
 * above. A batch that has edits shows through them, so it is not repeated.
 */
export function toEditLibrary(history: EditHistory): EditLibrary {
    const edits = toLibraryEdits(history).toSorted(
        (first, second) => Date.parse(second.edit.createdAt) - Date.parse(first.edit.createdAt),
    );
    const openBatches = history.batches.filter(
        (batch) => batch.edits.length === 0 && batch.stage !== "ready",
    );

    return { openBatches, edits };
}

/**
 * The edit the player shows: the one picked, or else the newest finished one, so a wide screen
 * opens on something to watch. Null when the pick is gone or nothing is listed.
 */
export function chooseShownEdit(
    edits: ReadonlyArray<LibraryEdit>,
    selectedEditId: string | null,
): LibraryEdit | null {
    if (selectedEditId !== null) {
        return edits.find((item) => item.edit.id === selectedEditId) ?? null;
    }

    return edits.find((item) => item.edit.status === "done") ?? edits[0] ?? null;
}

/** Where an edit came from: its batch, whose title already names the format, or the chat. */
export function toEditSource(item: LibraryEdit): string {
    const batch = item.batch;

    if (batch !== null) {
        return batch.title;
    }

    return `${toFormatName(item.edit.format)} · Feita direto no seu editor`;
}
