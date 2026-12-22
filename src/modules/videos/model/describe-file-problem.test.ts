import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES } from "#/modules/video-records/model/upload-limits";
import {
    describeFileProblem,
    findVideoExtension,
} from "#/modules/videos/model/describe-file-problem";

describe("video file selection", () => {
    it("requires a filename and a supported final extension", () => {
        for (const name of ["", ".mp4", "   .mov", "video.mp4.exe", "mp4"]) {
            expect(describeFileProblem({ name, size: 1024 })).toMatch(/Formato/u);
        }
        expect(findVideoExtension("Vídeo.1.M4V")).toBe(".m4v");
    });

    it("checks the byte count before reserving a slot", () => {
        const name = "video.mp4";
        for (const size of [
            0,
            -1,
            1.5,
            Number.NaN,
            Number.POSITIVE_INFINITY,
            MAX_UPLOAD_BYTES + 1,
        ]) {
            expect(describeFileProblem({ name, size })).not.toBeNull();
        }
        expect(describeFileProblem({ name, size: MAX_UPLOAD_BYTES })).toBeNull();
    });
});
