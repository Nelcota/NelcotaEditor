import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { groupClipsByPeriod, toClipPeriod } from "#/modules/videos/model/clip-period";
import type { LibraryClip } from "#/modules/videos/model/video-views";

// Monday, 7 December 2026, 10:00 in São Paulo.
const NOW = new Date("2026-12-07T13:00:00Z");

function makeItem(id: string, createdAt: string): LibraryClip {
    return {
        clip: {
            id,
            position: 1,
            title: `Corte ${id}`,
            reason: "",
            startSeconds: 0,
            endSeconds: 30,
            score: 80,
            status: "done",
            aspectRatio: "vertical",
            captionStyle: "karaoke",
            fileUrl: null,
            downloadUrl: null,
            posterUrl: null,
            sharePath: null,
            isShared: false,
        },
        videoId: "video-1",
        videoTitle: "Live",
        createdAt,
    };
}

describe("toClipPeriod", () => {
    it("puts a clip from this Monday morning in this week", () => {
        assert.equal(toClipPeriod("2026-12-07T03:30:00Z", NOW), "this-week");
    });

    it("keeps a clip from Sunday night in São Paulo in last week, though it is Monday in UTC", () => {
        assert.equal(toClipPeriod("2026-12-07T02:30:00Z", NOW), "last-week");
    });

    it("puts a clip from two weeks ago before", () => {
        assert.equal(toClipPeriod("2026-11-25T15:00:00Z", NOW), "older");
    });

    it("counts a clip dated ahead of now as this week", () => {
        assert.equal(toClipPeriod("2026-12-08T15:00:00Z", NOW), "this-week");
    });
});

describe("groupClipsByPeriod", () => {
    it("keeps the order inside each period and leaves out empty periods", () => {
        const items = [
            makeItem("a", "2026-12-07T12:00:00Z"),
            makeItem("b", "2026-11-20T12:00:00Z"),
            makeItem("c", "2026-12-07T11:00:00Z"),
        ];

        const groups = groupClipsByPeriod(items, NOW);

        assert.deepEqual(
            groups.map((group) => [group.id, group.items.map((item) => item.clip.id)]),
            [
                ["this-week", ["a", "c"]],
                ["older", ["b"]],
            ],
        );
    });
});
