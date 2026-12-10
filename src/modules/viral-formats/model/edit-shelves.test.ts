import { describe, expect, it } from "vitest";
import type { EditBatch, EditHistory } from "#/modules/viral-formats/model/edit-history";
import type { EditSessionStage } from "#/modules/viral-formats/model/edit-session-stage";
import type { EditStatus } from "#/modules/viral-formats/model/edit-status";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import { toEditShelves } from "#/modules/viral-formats/model/edit-shelves";

function makeEdit(id: string, status: EditStatus, createdAt = "2026-12-01T10:00:00Z"): EditView {
    return {
        id,
        videoId: `video-${id}`,
        title: `Edit ${id}`,
        format: "split-screen",
        status,
        errorMessage: null,
        createdAt,
    };
}

function makeBatch(id: string, stage: EditSessionStage, edits: Array<EditView> = []): EditBatch {
    return {
        id,
        workspaceId: id,
        title: `Batch ${id}`,
        format: "split-screen",
        status: "queued",
        stage,
        videoCount: 2,
        createdAt: "2026-12-01T09:00:00Z",
        edits,
        covers: edits.map((edit) => ({
            videoId: edit.videoId,
            thumbnailUrl: `/thumbnails/${edit.videoId}.jpg`,
        })),
    };
}

function history(batches: Array<EditBatch>, looseEdits: Array<EditView> = []): EditHistory {
    return { batches, looseEdits };
}

describe("toEditShelves", () => {
    it("puts each edit on the shelf of its status", () => {
        const batch = makeBatch("a", "editing", [
            makeEdit("1", "done"),
            makeEdit("2", "rendering"),
            makeEdit("3", "queued"),
            makeEdit("4", "failed"),
        ]);

        const shelves = toEditShelves(history([batch]));

        expect(shelves.ready.map((item) => item.edit.id)).toEqual(["1"]);
        expect(shelves.editing.map((item) => item.edit.id)).toEqual(["2", "3"]);
        expect(shelves.attention.map((item) => item.edit.id)).toEqual(["4"]);
    });

    it("lists the finished edits newest first across batches and loose edits", () => {
        const older = makeBatch("a", "ready", [makeEdit("1", "done", "2026-12-01T10:00:00Z")]);
        const newer = makeBatch("b", "ready", [makeEdit("2", "done", "2026-12-03T10:00:00Z")]);
        const loose = makeEdit("3", "done", "2026-12-02T10:00:00Z");

        const shelves = toEditShelves(history([newer, older], [loose]));

        expect(shelves.ready.map((item) => item.edit.id)).toEqual(["2", "3", "1"]);
    });

    it("keeps the batch and its raw video frame with each edit", () => {
        const batch = makeBatch("a", "ready", [makeEdit("1", "done")]);

        const [item] = toEditShelves(history([batch])).ready;

        expect(item?.batch?.id).toBe("a");
        expect(item?.posterUrl).toBe("/thumbnails/video-1.jpg");
    });

    it("leaves a loose edit without a batch or a frame", () => {
        const [item] = toEditShelves(history([], [makeEdit("1", "done")])).ready;

        expect(item?.batch).toBeNull();
        expect(item?.posterUrl).toBeNull();
    });

    it("asks the person for batches still being filled or waiting to be sent", () => {
        const shelves = toEditShelves(
            history([makeBatch("a", "draft"), makeBatch("b", "send"), makeBatch("c", "ready")]),
        );

        expect(shelves.waitingBatches.map((batch) => batch.id)).toEqual(["a", "b"]);
    });

    it("asks the person for a batch whose raw videos all failed before any edit", () => {
        const shelves = toEditShelves(history([makeBatch("a", "attention")]));

        expect(shelves.waitingBatches.map((batch) => batch.id)).toEqual(["a"]);
    });

    it("keeps a batch needing attention off the waiting shelf when a failed edit shows it", () => {
        const batch = makeBatch("a", "attention", [makeEdit("1", "failed")]);

        const shelves = toEditShelves(history([batch]));

        expect(shelves.waitingBatches).toEqual([]);
        expect(shelves.attention.map((item) => item.edit.id)).toEqual(["1"]);
    });

    it("shows a batch Claude received but has not started as in progress", () => {
        const shelves = toEditShelves(history([makeBatch("a", "received")]));

        expect(shelves.startingBatches.map((batch) => batch.id)).toEqual(["a"]);
    });
});
