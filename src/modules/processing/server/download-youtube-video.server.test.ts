import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    buildYtDlpArguments,
    describeSkippedDownload,
    downloadYoutubeVideo,
} from "#/modules/processing/server/download-youtube-video.server";
import { runCommand } from "#/shared/server/run-command.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

vi.mock("#/shared/server/env.server", () => ({
    getEnvironment: () => ({ YOUTUBE_COOKIES_BASE64: undefined }),
}));

vi.mock(import("#/shared/server/run-command.server"), async (importOriginal) => ({
    ...(await importOriginal()),
    runCommand: vi.fn(),
}));

const VIDEO_URL = "https://www.youtube.com/watch?v=jNQXAC9IVRw";
const OUTPUT_TEMPLATE = "/app/storage/videos/abc/source.%(ext)s";
const COOKIES_PATH = "/app/work/abc/youtube-cookies.txt";
const VIDEO = { sourceUrl: VIDEO_URL, title: "Vídeo do YouTube" };

/** Stands in for a yt-dlp that never ends on its own: it stops only when its signal aborts. */
function runUntilAborted(
    _command: string,
    _args: ReadonlyArray<string>,
    options: { signal?: AbortSignal } = {},
): Promise<string> {
    const signal = options.signal;

    if (signal === undefined) {
        return Promise.reject(new Error("yt-dlp ran without a signal"));
    }

    if (signal.aborted === true) {
        return Promise.reject(signal.reason);
    }

    return new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason));
    });
}

async function downloadInTempFolder(signal: AbortSignal): Promise<unknown> {
    const outputDirectory = await mkdtemp(path.join(tmpdir(), "nelcota-youtube-"));

    try {
        return await downloadYoutubeVideo(VIDEO, {
            outputDirectory,
            signal,
            onProgress: () => {},
        });
    } finally {
        await rm(outputDirectory, { recursive: true, force: true });
    }
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe("buildYtDlpArguments", () => {
    it("ignores every yt-dlp config file", () => {
        const ytDlpArguments = buildYtDlpArguments(VIDEO_URL, OUTPUT_TEMPLATE, null);

        assert.equal(ytDlpArguments[0], "--ignore-config");
    });

    it("passes the URL last, after the end of options", () => {
        const ytDlpArguments = buildYtDlpArguments(VIDEO_URL, OUTPUT_TEMPLATE, null);

        assert.deepEqual(ytDlpArguments.slice(-2), ["--", VIDEO_URL]);
    });

    it("passes the cookies file when one is configured", () => {
        const ytDlpArguments = buildYtDlpArguments(VIDEO_URL, OUTPUT_TEMPLATE, COOKIES_PATH);
        const cookiesIndex = ytDlpArguments.indexOf("--cookies");

        assert.equal(ytDlpArguments[cookiesIndex + 1], COOKIES_PATH);
    });

    it("sends no cookies when none are configured", () => {
        const ytDlpArguments = buildYtDlpArguments(VIDEO_URL, OUTPUT_TEMPLATE, null);

        assert.equal(ytDlpArguments.includes("--cookies"), false);
    });

    it("gives up on a connection that stops sending", () => {
        const ytDlpArguments = buildYtDlpArguments(VIDEO_URL, OUTPUT_TEMPLATE, null);
        const socketTimeoutIndex = ytDlpArguments.indexOf("--socket-timeout");

        assert.equal(ytDlpArguments[socketTimeoutIndex + 1], "30");
    });
});

describe("downloadYoutubeVideo", () => {
    it("stops a download that passes its time limit with a message for the person", async () => {
        vi.mocked(runCommand).mockImplementation(runUntilAborted);
        const expiredLimit = AbortSignal.abort(new DOMException("Time limit", "TimeoutError"));
        vi.spyOn(AbortSignal, "timeout").mockReturnValue(expiredLimit);

        const run = downloadInTempFolder(new AbortController().signal);

        await expect(run).rejects.toThrow(UserFacingError);
    });

    it("passes a cancel of the run on as it is", async () => {
        vi.mocked(runCommand).mockImplementation(runUntilAborted);
        const cancelReason = new Error("cancelled");

        const run = downloadInTempFolder(AbortSignal.abort(cancelReason));

        await expect(run).rejects.toBe(cancelReason);
    });
});

describe("describeSkippedDownload", () => {
    it("says how long a video over the limit is", () => {
        const message = describeSkippedDownload("NELCOTA_DURATION 19141\n");

        assert.equal(
            message,
            "Este vídeo tem 5h19min e o limite é de 3 horas. Corte o vídeo e envie o arquivo, ou escolha outro link.",
        );
    });

    it("blames availability when the video is within the limit", () => {
        const message = describeSkippedDownload("NELCOTA_DURATION 600\n");

        assert.match(message, /não liberou este vídeo/);
    });

    it("blames availability when yt-dlp reported no duration", () => {
        const message = describeSkippedDownload("NELCOTA_DURATION null\n");

        assert.match(message, /não liberou este vídeo/);
    });
});
