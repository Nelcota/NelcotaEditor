import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
    buildClipOutputFileName,
    toClipFileVersion,
    toClipPosterFileName,
} from "#/modules/clips/model/clip-output-file";

const CLIP_ID = "6f1c2f0e-6a43-4d8e-9a39-0c2b8f0f4a11";

describe("buildClipOutputFileName", () => {
    it("gives a render of a newer draft a different file than the previous render", () => {
        const previousFile = buildClipOutputFileName(CLIP_ID, 3);

        const nextFile = buildClipOutputFileName(CLIP_ID, 4);

        assert.notEqual(nextFile, previousFile);
    });

    it("names the file after the clip and keeps the mp4 extension", () => {
        const fileName = buildClipOutputFileName(CLIP_ID, 0);

        assert.equal(fileName, `${CLIP_ID}-v0.mp4`);
    });

    it("rejects an empty clip id", () => {
        assert.throws(() => buildClipOutputFileName("  ", 1), RangeError);
    });

    it("rejects a version that is negative, fractional or not finite", () => {
        for (const version of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
            assert.throws(() => buildClipOutputFileName(CLIP_ID, version), RangeError);
        }
    });
});

describe("toClipPosterFileName", () => {
    it("names the poster after its render with a jpg extension", () => {
        const posterFile = toClipPosterFileName(`${CLIP_ID}-v2.mp4`);

        assert.equal(posterFile, `${CLIP_ID}-v2.jpg`);
    });

    it("rejects a file that is not a rendered clip", () => {
        assert.throws(() => toClipPosterFileName("thumbnail.jpg"), RangeError);
    });
});

describe("toClipFileVersion", () => {
    it("names the render after its stored file, so a newer render changes it", () => {
        const version = toClipFileVersion(`videos/abc/clips/${CLIP_ID}-v2.mp4`);

        assert.equal(version, `${CLIP_ID}-v2`);
        assert.notEqual(toClipFileVersion(`videos/abc/clips/${CLIP_ID}-v3.mp4`), version);
    });

    it("rejects a path without a file name", () => {
        assert.throws(() => toClipFileVersion("videos/abc/clips/"), RangeError);
    });
});
