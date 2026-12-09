import { once } from "node:events";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AudioChunk } from "#/modules/transcription/server/extract-audio-chunks.server";
import {
    transcribeChunks,
    transcribeWithinLimit,
} from "#/modules/transcription/server/transcribe-chunks.server";
import { transcribeAudioChunk } from "#/modules/transcription/server/whisper-client.server";

vi.mock("#/modules/transcription/server/whisper-client.server", () => ({
    transcribeAudioChunk: vi.fn(),
}));

vi.mock("#/shared/server/env.server", () => ({
    getEnvironment: () => ({ TRANSCRIPTION_CONCURRENCY: 3 }),
}));

class ChunkFailedError extends Error {
    constructor() {
        super("Chunk failed");
        this.name = "ChunkFailedError";
    }
}

class RequestAbortedError extends Error {
    constructor() {
        super("Request aborted");
        this.name = "RequestAbortedError";
    }
}

const FAILING_CHUNK: AudioChunk = { absolutePath: "/audio/chunk-0000.wav", offsetSeconds: 0 };
const SLOW_CHUNK: AudioChunk = { absolutePath: "/audio/chunk-0001.wav", offsetSeconds: 120 };

/** Answers only when its request is aborted, like an SDK call that is still uploading. */
async function waitForAbort(signal: AbortSignal, events: Array<string>): Promise<never> {
    if (signal.aborted === false) {
        await once(signal, "abort");
    }

    events.push("slow request aborted");
    throw new RequestAbortedError();
}

afterEach(() => {
    vi.resetAllMocks();
});

describe("transcribeChunks", () => {
    it("aborts the other requests when one chunk fails, and waits for them before rejecting", async () => {
        const events: Array<string> = [];
        vi.mocked(transcribeAudioChunk).mockImplementation(async (chunk, _language, signal) => {
            if (chunk === FAILING_CHUNK) {
                throw new ChunkFailedError();
            }

            return waitForAbort(signal, events);
        });

        const run = transcribeChunks(
            {
                chunks: [SLOW_CHUNK, FAILING_CHUNK],
                concurrency: 3,
                language: "pt",
                signal: new AbortController().signal,
            },
            () => undefined,
        );
        await expect(run).rejects.toThrow(ChunkFailedError);
        events.push("run rejected");

        expect(events).toEqual(["slow request aborted", "run rejected"]);
    });

    it("stops every request when the run is cancelled", async () => {
        const events: Array<string> = [];
        const cancellation = new AbortController();
        vi.mocked(transcribeAudioChunk).mockImplementation(async (_chunk, _language, signal) =>
            waitForAbort(signal, events),
        );

        const run = transcribeChunks(
            {
                chunks: [SLOW_CHUNK, FAILING_CHUNK],
                concurrency: 3,
                language: "pt",
                signal: cancellation.signal,
            },
            () => undefined,
        );
        cancellation.abort();

        await expect(run).rejects.toThrow(RequestAbortedError);
        expect(events).toEqual(["slow request aborted", "slow request aborted"]);
    });

    it("respects the chunk limit and joins the words in input order", async () => {
        vi.mocked(transcribeAudioChunk).mockImplementation(async (chunk) => ({
            language: "pt",
            words: [
                {
                    text: chunk.absolutePath,
                    startSeconds: chunk.offsetSeconds,
                    endSeconds: chunk.offsetSeconds + 1,
                },
            ],
        }));

        const run = transcribeChunks(
            {
                chunks: [FAILING_CHUNK, SLOW_CHUNK],
                concurrency: 1,
                language: null,
                signal: new AbortController().signal,
            },
            () => undefined,
        );

        expect(transcribeAudioChunk).toHaveBeenCalledTimes(1);

        const transcription = await run;
        expect(transcribeAudioChunk).toHaveBeenCalledTimes(2);
        expect(transcription.language).toBe("pt");
        expect(transcription.words.map((word) => word.startSeconds)).toEqual([0, 120]);
    });
});

describe("transcribeWithinLimit", () => {
    it("sends no more requests at once than TRANSCRIPTION_CONCURRENCY, across callers", async () => {
        const releases: Array<() => void> = [];
        vi.mocked(transcribeAudioChunk).mockImplementation(
            () =>
                new Promise((resolve) => {
                    releases.push(() => resolve({ language: null, words: [] }));
                }),
        );
        const signal = new AbortController().signal;
        const chunks = [0, 1, 2, 3].map((index) => ({
            absolutePath: `/audio/asset-${index}.wav`,
            offsetSeconds: 0,
        }));

        const requests = chunks.map((chunk) => transcribeWithinLimit(chunk, null, signal));
        await vi.waitFor(() => expect(transcribeAudioChunk).toHaveBeenCalledTimes(3));
        releases[0]?.();
        await vi.waitFor(() => expect(transcribeAudioChunk).toHaveBeenCalledTimes(4));
        for (const release of releases) {
            release();
        }

        await Promise.all(requests);
        expect(transcribeAudioChunk).toHaveBeenCalledTimes(4);
    });
});
