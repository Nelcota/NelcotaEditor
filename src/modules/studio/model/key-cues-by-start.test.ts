import { describe, expect, it } from "vitest";
import type { CaptionCue } from "#/modules/clips/model/clip-studio";
import { keyCuesByStart } from "#/modules/studio/model/key-cues-by-start";

function cueAt(startSeconds: number, endSeconds: number): CaptionCue {
    return { startSeconds, endSeconds, words: [{ text: "oi", startSeconds, endSeconds }] };
}

function listKeys(cues: Array<CaptionCue>): Array<string> {
    return keyCuesByStart(cues).map((keyedCue) => keyedCue.key);
}

describe("keyCuesByStart", () => {
    it("keys each cue by its start time", () => {
        const keys = listKeys([cueAt(10, 11), cueAt(11, 12)]);

        expect(keys).toEqual(["10", "11"]);
    });

    it("keeps the keys of the cues after one that was split", () => {
        const before = listKeys([cueAt(10, 11), cueAt(11, 12), cueAt(12, 13)]);

        const after = listKeys([cueAt(10, 10.5), cueAt(10.5, 11), cueAt(11, 12), cueAt(12, 13)]);

        expect(after.slice(2)).toEqual(before.slice(1));
    });

    it("gives distinct keys to cues that start at the same time", () => {
        const keys = listKeys([cueAt(10, 10), cueAt(10, 11)]);

        expect(new Set(keys).size).toBe(2);
    });
});
