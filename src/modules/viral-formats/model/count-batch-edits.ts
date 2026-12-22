import type { EditSessionView } from "#/modules/viral-formats/model/edit-session";

export interface BatchEditCounts {
    /** Raw videos that can still be edited; a failed upload never will be. */
    total: number;
    done: number;
    working: number;
    failed: number;
}

/** A failed revision still needs an edit. A failed upload has no usable source. */
export function hasVideoAwaitingEdit(session: Pick<EditSessionView, "videos" | "edits">): boolean {
    const { total, done, working } = countBatchEdits(session);
    return total > done + working;
}

/** How far the batch's edits got, one per usable raw video, as the video grid pairs them. */
export function countBatchEdits(
    session: Pick<EditSessionView, "videos" | "edits">,
): BatchEditCounts {
    const editsByVideo = new Map(session.edits.map((edit) => [edit.videoId, edit]));
    const counts: BatchEditCounts = { total: 0, done: 0, working: 0, failed: 0 };

    for (const video of session.videos) {
        if (video.hasFailed === true) {
            continue;
        }

        counts.total += 1;
        const status = editsByVideo.get(video.id)?.status;

        if (status === "done") {
            counts.done += 1;
        }

        if (status === "queued" || status === "rendering") {
            counts.working += 1;
        }

        if (status === "failed") {
            counts.failed += 1;
        }
    }

    return counts;
}
