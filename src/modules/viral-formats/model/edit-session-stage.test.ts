import { describe, expect, it } from "vitest";
import { toEditSessionStage } from "#/modules/viral-formats/model/edit-session-stage";

const SENT_AT = new Date("2026-12-01T10:00:00Z");

describe("toEditSessionStage", () => {
    it("waits for every usable transcript before showing the request", () => {
        expect(
            toEditSessionStage({
                status: "queued",
                claudeReceivedAt: null,
                videos: [{ hasFailed: false, isReady: false, editStatus: null }],
            }),
        ).toBe("preparing");
    });

    it("is ready once every usable video is edited, even when another raw video failed", () => {
        const stage = toEditSessionStage({
            status: "queued",
            claudeReceivedAt: SENT_AT,
            videos: [
                { hasFailed: false, isReady: true, editStatus: "done" },
                { hasFailed: true, isReady: false, editStatus: null },
            ],
        });

        expect(stage).toBe("ready");
    });

    it("keeps showing the edits in progress while one of them failed", () => {
        const stage = toEditSessionStage({
            status: "queued",
            claudeReceivedAt: SENT_AT,
            videos: [
                { hasFailed: false, isReady: true, editStatus: "failed" },
                { hasFailed: false, isReady: true, editStatus: "rendering" },
            ],
        });

        expect(stage).toBe("editing");
    });

    it("needs attention once a failed edit is all that is left", () => {
        const stage = toEditSessionStage({
            status: "queued",
            claudeReceivedAt: SENT_AT,
            videos: [
                { hasFailed: false, isReady: true, editStatus: "failed" },
                { hasFailed: false, isReady: true, editStatus: "done" },
            ],
        });

        expect(stage).toBe("attention");
    });

    it("needs attention when no raw video could be used", () => {
        const stage = toEditSessionStage({
            status: "queued",
            claudeReceivedAt: null,
            videos: [{ hasFailed: true, isReady: false, editStatus: null }],
        });

        expect(stage).toBe("attention");
    });
});
