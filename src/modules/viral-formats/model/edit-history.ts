import type { EditSessionSummary } from "#/modules/viral-formats/model/edit-session";
import type { EditView } from "#/modules/viral-formats/model/edit-view";

/** A raw video of a batch as a small frame on its card. */
export interface BatchCover {
    videoId: string;
    /** Null until the worker took a frame. */
    thumbnailUrl: string | null;
}

/** A batch as Minhas edições lists it: its stage and the latest edit of each of its videos. */
export interface EditBatch extends EditSessionSummary {
    /** The batch page lives under the format's first batch: /edits/$workspaceId?batch=$id. */
    workspaceId: string;
    edits: Array<EditView>;
    /** The batch's raw videos in the order they were added. */
    covers: Array<BatchCover>;
}

export interface EditHistory {
    /** Newest first. */
    batches: Array<EditBatch>;
    /** Edits Claude made without a batch, newest first. */
    looseEdits: Array<EditView>;
}
