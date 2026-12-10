import { describe, expect, it } from "vitest";
import { countBatchEdits } from "#/modules/viral-formats/model/count-batch-edits";
import type { SessionVideo } from "#/modules/viral-formats/model/edit-session";
import type { EditStatus } from "#/modules/viral-formats/model/edit-status";
import type { EditView } from "#/modules/viral-formats/model/edit-view";

function makeVideo(id: string, hasFailed: boolean): SessionVideo {
    return {
        id,
        title: `${id}.mp4`,
        status: "done",
        progressPercent: 100,
        durationSeconds: 30,
        sourceBytes: 1000,
        thumbnailUrl: null,
        isReady: hasFailed === false,
        hasFailed,
    };
}

function makeEdit(videoId: string, status: EditStatus): EditView {
    return {
        id: `edit-${videoId}`,
        videoId,
        title: videoId,
        format: "split-screen",
        status,
        errorMessage: null,
        createdAt: "2026-12-01T10:00:00.000Z",
    };
}

describe("countBatchEdits", () => {
    it("counts each usable video by the state of its edit", () => {
        const counts = countBatchEdits({
            videos: ["a", "b", "c", "d", "e"].map((id) => makeVideo(id, false)),
            edits: [
                makeEdit("a", "done"),
                makeEdit("b", "done"),
                makeEdit("c", "rendering"),
                makeEdit("d", "queued"),
                makeEdit("e", "failed"),
            ],
        });

        expect(counts).toEqual({ total: 5, done: 2, working: 2, failed: 1 });
    });

    it("leaves out raw videos that failed, and their edits", () => {
        const counts = countBatchEdits({
            videos: [makeVideo("a", false), makeVideo("b", true)],
            edits: [makeEdit("a", "done"), makeEdit("b", "done")],
        });

        expect(counts).toEqual({ total: 1, done: 1, working: 0, failed: 0 });
    });

    it("counts a video with no edit yet only in the total", () => {
        const counts = countBatchEdits({ videos: [makeVideo("a", false)], edits: [] });

        expect(counts).toEqual({ total: 1, done: 0, working: 0, failed: 0 });
    });
});
