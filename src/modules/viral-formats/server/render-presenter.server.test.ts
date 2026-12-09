import { describe, expect, it } from "vitest";
import { buildFormatFfmpegArguments } from "#/modules/viral-formats/server/render-presenter.server";

const THREADS = { decoderThreads: "2", encoderThreads: "3" };

describe("buildFormatFfmpegArguments", () => {
    it("bounds the decoder of every input and the encoder before the output", () => {
        const args = buildFormatFfmpegArguments(
            ["-i", "raw.mp4", "-i", "logo.png", "-c:v", "libx264", "output.mp4"],
            THREADS,
        );

        expect(args).toEqual([
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-filter_complex_threads",
            "3",
            "-filter_threads",
            "3",
            "-threads",
            "2",
            "-i",
            "raw.mp4",
            "-threads",
            "2",
            "-i",
            "logo.png",
            "-c:v",
            "libx264",
            "-threads",
            "3",
            "output.mp4",
        ]);
    });

    it("rejects a run without an output", () => {
        expect(() => buildFormatFfmpegArguments([], THREADS)).toThrow(RangeError);
    });
});
