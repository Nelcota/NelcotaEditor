import { describe, expect, it } from "vitest";
import { matchesVideoHeader } from "#/shared/server/file-storage/video-header.server";

const MP4 = Buffer.from("000000186674797069736f6d0000020069736f6d69736f32", "hex");
const EBML = Buffer.from("1a45dfa39f4286810142f7810142f2810442f381084282", "hex");

describe("matchesVideoHeader", () => {
    it("checks the signatures of all accepted containers", () => {
        for (const extension of ["mp4", "mov", "m4v"]) {
            expect(matchesVideoHeader(MP4, extension)).toBe(true);
        }
        expect(
            matchesVideoHeader(Buffer.from("0000000877696465000000886d646174", "hex"), "mov"),
        ).toBe(true);
        expect(matchesVideoHeader(Buffer.from("RIFF0000AVI LIST"), "avi")).toBe(true);
        expect(
            matchesVideoHeader(
                Buffer.concat([EBML, Buffer.from([0x84]), Buffer.from("webm")]),
                "webm",
            ),
        ).toBe(true);
        expect(
            matchesVideoHeader(
                Buffer.concat([EBML, Buffer.from([0x88]), Buffer.from("matroska")]),
                "mkv",
            ),
        ).toBe(true);
    });

    it("rejects short, mismatched, audio and image inputs", () => {
        expect(matchesVideoHeader(MP4.subarray(0, 17), "mp4")).toBe(false);
        expect(matchesVideoHeader(MP4, "avi")).toBe(false);
        expect(matchesVideoHeader(Buffer.from("RIFF0000WAVEfmt "), "avi")).toBe(false);
        expect(matchesVideoHeader(EBML, "mkv")).toBe(false);
        expect(matchesVideoHeader(Buffer.concat([EBML, Buffer.from("webm")]), "webm")).toBe(false);
        expect(
            matchesVideoHeader(Buffer.from("0000000366726565000000886d646174", "hex"), "mov"),
        ).toBe(false);
        for (const brand of ["M4A ", "heic", "avif"]) {
            const header = Buffer.from(MP4);
            header.write(brand, 8);
            expect(matchesVideoHeader(header, "mp4")).toBe(false);
        }
    });
});
