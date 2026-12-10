import { describe, expect, it } from "vitest";
import type { EditBatch, EditHistory } from "#/modules/viral-formats/model/edit-history";
import {
    chooseShownEdit,
    toEditLibrary,
    toEditSource,
} from "#/modules/viral-formats/model/edit-library";
import type { EditSessionStage } from "#/modules/viral-formats/model/edit-session-stage";
import type { EditStatus } from "#/modules/viral-formats/model/edit-status";
import type { EditView } from "#/modules/viral-formats/model/edit-view";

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

describe("toEditLibrary", () => {
    it("lists every edit newest first across batches and loose edits", () => {
        const older = makeBatch("a", "ready", [makeEdit("1", "done", "2026-12-01T10:00:00Z")]);
        const newer = makeBatch("b", "editing", [
            makeEdit("2", "rendering", "2026-12-03T10:00:00Z"),
        ]);
        const loose = makeEdit("3", "failed", "2026-12-02T10:00:00Z");

        const library = toEditLibrary(history([newer, older], [loose]));

        expect(library.edits.map((item) => item.edit.id)).toEqual(["2", "3", "1"]);
    });

    it("keeps the batch and its raw video frame with each edit", () => {
        const batch = makeBatch("a", "ready", [makeEdit("1", "done")]);

        const [item] = toEditLibrary(history([batch])).edits;

        expect(item?.batch?.id).toBe("a");
        expect(item?.thumbnailUrl).toBe("/thumbnails/video-1.jpg");
    });

    it("leaves a loose edit without a batch or a frame", () => {
        const [item] = toEditLibrary(history([], [makeEdit("1", "done")])).edits;

        expect(item?.batch).toBeNull();
        expect(item?.thumbnailUrl).toBeNull();
    });

    it("lists the batches that have no edit yet as open", () => {
        const library = toEditLibrary(
            history([
                makeBatch("a", "draft"),
                makeBatch("b", "send"),
                makeBatch("c", "received"),
                makeBatch("d", "attention"),
            ]),
        );

        expect(library.openBatches.map((batch) => batch.id)).toEqual(["a", "b", "c", "d"]);
    });

    it("leaves a batch out of the open ones once its edits are listed", () => {
        const batch = makeBatch("a", "attention", [makeEdit("1", "failed")]);

        const library = toEditLibrary(history([batch]));

        expect(library.openBatches).toEqual([]);
        expect(library.edits.map((item) => item.edit.id)).toEqual(["1"]);
    });
});

describe("chooseShownEdit", () => {
    const edits = toEditLibrary(
        history([
            makeBatch("a", "editing", [
                makeEdit("1", "rendering", "2026-12-03T10:00:00Z"),
                makeEdit("2", "done", "2026-12-02T10:00:00Z"),
                makeEdit("3", "done", "2026-12-01T10:00:00Z"),
            ]),
        ]),
    ).edits;

    it("shows the picked edit", () => {
        expect(chooseShownEdit(edits, "3")?.edit.id).toBe("3");
    });

    it("shows the newest finished edit when none is picked", () => {
        expect(chooseShownEdit(edits, null)?.edit.id).toBe("2");
    });

    it("shows the newest edit when none is finished", () => {
        const unfinished = edits.filter((item) => item.edit.status !== "done");

        expect(chooseShownEdit(unfinished, null)?.edit.id).toBe("1");
    });

    it("shows nothing when the picked edit is gone", () => {
        expect(chooseShownEdit(edits, "missing")).toBeNull();
    });

    it("shows nothing when the list is empty", () => {
        expect(chooseShownEdit([], null)).toBeNull();
    });
});

describe("toEditSource", () => {
    it("names the batch, whose title already carries the format", () => {
        const batch = makeBatch("a", "ready", [makeEdit("1", "done")]);
        const item = { edit: makeEdit("1", "done"), batch, thumbnailUrl: null };

        expect(toEditSource(item)).toBe("Batch a");
    });

    it("names the format and the chat for a loose edit", () => {
        const item = { edit: makeEdit("1", "done"), batch: null, thumbnailUrl: null };

        expect(toEditSource(item)).toBe("Tela dividida · Feita direto no seu editor");
    });
});
