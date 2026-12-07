import type { EditSessionSummary } from "#/modules/viral-formats/model/edit-session";
import type { EditView } from "#/modules/viral-formats/model/edit-view";

/** A batch as Minhas edições lists it: its stage and the latest edit of each of its videos. */
export interface EditBatch extends EditSessionSummary {
    /** The batch page lives under the format's first batch: /edits/$workspaceId?batch=$id. */
    workspaceId: string;
    edits: Array<EditView>;
}

export interface EditHistory {
    /** Newest first. */
    batches: Array<EditBatch>;
    /** Edits Claude made without a batch, newest first. */
    looseEdits: Array<EditView>;
}
