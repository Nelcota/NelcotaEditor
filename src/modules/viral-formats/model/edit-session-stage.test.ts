import { describe, expect, it } from "vitest";
import { toEditSessionStage } from "#/modules/viral-formats/model/edit-session-stage";

const SENT_AT = new Date("2026-12-01T10:00:00Z");

describe("toEditSessionStage", () => {
    it("is ready once every usable video is edited, even when another raw video failed", () => {
        const stage = toEditSessionStage({
            status: "queued",
            claudeReceivedAt: SENT_AT,
            videos: [
                { hasFailed: false, editStatus: "done" },
                { hasFailed: true, editStatus: null },
            ],
        });

        expect(stage).toBe("ready");
    });

    it("keeps showing the edits in progress while one of them failed", () => {
        const stage = toEditSessionStage({
            status: "queued",
            claudeReceivedAt: SENT_AT,
            videos: [
                { hasFailed: false, editStatus: "failed" },
                { hasFailed: false, editStatus: "rendering" },
            ],
        });

        expect(stage).toBe("editing");
    });

    it("needs attention once a failed edit is all that is left", () => {
        const stage = toEditSessionStage({
            status: "queued",
            claudeReceivedAt: SENT_AT,
            videos: [
                { hasFailed: false, editStatus: "failed" },
                { hasFailed: false, editStatus: "done" },
            ],
        });

        expect(stage).toBe("attention");
    });

    it("needs attention when no raw video could be used", () => {
        const stage = toEditSessionStage({
            status: "queued",
            claudeReceivedAt: null,
            videos: [{ hasFailed: true, editStatus: null }],
        });

        expect(stage).toBe("attention");
    });
});
