import { describe, expect, it } from "vitest";
import { EDIT_ASSET_QUEUE_OPTIONS } from "#/modules/viral-formats/server/edit-asset-queue.server";

describe("EDIT_ASSET_QUEUE_OPTIONS", () => {
    it("gives an asset 20 minutes, since it waits for render and Whisper slots", () => {
        expect(EDIT_ASSET_QUEUE_OPTIONS.expireInSeconds).toBe(1_200);
        expect(EDIT_ASSET_QUEUE_OPTIONS.retryLimit).toBe(2);
    });
});
