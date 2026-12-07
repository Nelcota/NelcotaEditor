import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { clipsSearchSchema, toClipsSearch } from "#/modules/videos/model/clips-search";

describe("toClipsSearch", () => {
    it("keeps an empty search out of the URL", () => {
        assert.deepEqual(toClipsSearch("  "), {});
    });

    it("keeps a trimmed search", () => {
        assert.deepEqual(toClipsSearch(" receita "), { q: "receita" });
    });
});

describe("clipsSearchSchema", () => {
    it("drops the old order and view parameters instead of failing the page", () => {
        const search = clipsSearchSchema.parse({ q: "receita", order: "best", view: "table" });

        assert.deepEqual(search, { q: "receita" });
    });
});
