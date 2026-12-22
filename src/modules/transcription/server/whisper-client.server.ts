import * as Effect from "effect/Effect";
import { openAsBlob } from "node:fs";
import OpenAI, { APIConnectionError, APIError, APIUserAbortError, toFile } from "openai";
import { z } from "zod";
import { MAX_CAPTION_WORD_LENGTH } from "#/modules/transcription/model/transcript-word";
import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { AUDIO_CHUNK_SECONDS } from "#/modules/transcription/server/extract-audio-chunks.server";
import type { AudioChunk } from "#/modules/transcription/server/extract-audio-chunks.server";
import { getEnvironment } from "#/shared/server/env.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

// speaches implements the OpenAI audio API and ignores the key, but the SDK requires one.
const LOCAL_API_KEY = "speaches";
const MAX_RETRIES = 2;
const MILLISECONDS_PER_SECOND = 1_000;
// A 2-minute chunk takes about 30s with 3 in parallel (see TRANSCRIPTION_CONCURRENCY). Allowing
// 1.5 times the chunk's own length (180s, like DeepSeek) covers a slow or busy server; the SDK
// default (600s, retried twice) let one stuck chunk hold the video for half an hour.
const CHUNK_TIMEOUT_TO_LENGTH_RATIO = 1.5;
const CHUNK_REQUEST_TIMEOUT_MILLISECONDS =
    AUDIO_CHUNK_SECONDS * CHUNK_TIMEOUT_TO_LENGTH_RATIO * MILLISECONDS_PER_SECOND;
// The SDK retries a timeout exactly like a dropped connection, and speaches keeps running the
// inference of a request that timed out, so every retry piles more work on a server that is
// already behind. One retry still gets past a connection blip or a restart; a chunk that keeps
// timing out now fails after two attempts, about 6 minutes, instead of three (about 9).
const CHUNK_REQUEST_MAX_RETRIES = 1;
// The first download of the model takes a few minutes; one still running after five is stuck.
// The SDK default (600s, retried twice) held the video for half an hour before saying so. One
// retry still gets past a connection blip or a restart of speaches.
const MODEL_REQUEST_TIMEOUT_SECONDS = 300;
const MODEL_REQUEST_TIMEOUT_MILLISECONDS = MODEL_REQUEST_TIMEOUT_SECONDS * MILLISECONDS_PER_SECOND;
const MODEL_REQUEST_MAX_RETRIES = 1;

const TRANSCRIPTION_UNAVAILABLE_MESSAGE =
    "A transcrição está indisponível agora. Tente de novo em alguns minutos.";
const TRANSCRIPTION_FAILED_MESSAGE =
    "Não conseguimos transcrever a fala deste vídeo. Tente de novo em alguns minutos.";

// The SDK types the answer but does not check it. speaches answers `words: []` for silence and
// `words: null` when it produced no word timestamps; only the first is a real empty chunk, so a
// missing list must fail instead of being saved as a transcript with no speech.
const whisperResponseSchema = z.object({
    language: z.string().trim().min(1).optional().catch(undefined),
    words: z.array(z.object({ word: z.string(), start: z.number(), end: z.number() })),
});

type WhisperWord = z.infer<typeof whisperResponseSchema>["words"][number];

export class WhisperResponseError extends Error {
    constructor() {
        super("Whisper server answered with an unexpected response shape");
        this.name = "WhisperResponseError";
    }
}

export interface ChunkTranscription {
    language: string | null;
    words: Array<TranscriptWord>;
}

/**
 * Says the transcription is the step that failed instead of the generic failure; the SDK error
 * stays as the cause, for the server log. Cancellation passes through untouched.
 * APIConnectionTimeoutError extends APIConnectionError.
 */
export function toUserFacingError(error: unknown): unknown {
    if (error instanceof APIUserAbortError || error instanceof APIError === false) {
        return error;
    }

    if (error instanceof APIConnectionError) {
        return new UserFacingError(TRANSCRIPTION_UNAVAILABLE_MESSAGE, { cause: error });
    }

    return new UserFacingError(TRANSCRIPTION_FAILED_MESSAGE, { cause: error });
}

// One client per process, so every chunk reuses the same connection pool.
let cachedClient: OpenAI | null = null;

function getWhisperClient(): OpenAI {
    if (cachedClient !== null) {
        return cachedClient;
    }

    const environment = getEnvironment();
    cachedClient = new OpenAI({
        apiKey: LOCAL_API_KEY,
        baseURL: `${environment.WHISPER_URL}/v1`,
        maxRetries: MAX_RETRIES,
    });
    return cachedClient;
}

/** Downloads the model on first use; speaches answers 201 when it is already there. */
export async function ensureWhisperModel(signal: AbortSignal): Promise<void> {
    const environment = getEnvironment();
    const client = getWhisperClient();

    // A speaches-only route, so it goes through the SDK's generic POST (same retries and errors).
    // The first download can take minutes, so cancelling the video must stop the wait.
    await Effect.runPromise(
        Effect.tryPromise({
            try: () =>
                client.post(`/models/${environment.WHISPER_MODEL}`, {
                    signal,
                    timeout: MODEL_REQUEST_TIMEOUT_MILLISECONDS,
                    maxRetries: MODEL_REQUEST_MAX_RETRIES,
                }),
            catch: toUserFacingError,
        }),
    );
}

function toLanguageOption(language: string): { language?: string } {
    if (language.length === 0) {
        return {};
    }

    return { language };
}

function clampToChunk(seconds: number): number {
    return Math.min(AUDIO_CHUNK_SECONDS, Math.max(0, seconds));
}

/**
 * Whisper sometimes reports a slightly negative start, an end before the start, an end past the
 * chunk, or a word that starts before the previous one ends. Clamping to the chunk keeps words of
 * neighbouring chunks from overlapping, and starting no earlier than the previous word keeps words
 * of one chunk apart: the Studio draft rejects overlapping words, so the default captions would
 * fail it. Times are in seconds of the chunk. Words are cut to the caption limit (a spoken URL
 * can be longer).
 */
function toChunkWord(word: WhisperWord, earliestStartSeconds: number): TranscriptWord {
    const startSeconds = Math.max(earliestStartSeconds, clampToChunk(word.start));
    const endSeconds = Math.max(startSeconds, clampToChunk(word.end));
    const text = Array.from(word.word.trim()).slice(0, MAX_CAPTION_WORD_LENGTH).join("");

    return { text, startSeconds, endSeconds };
}

function toTranscriptWords(
    words: Array<WhisperWord>,
    offsetSeconds: number,
): Array<TranscriptWord> {
    const transcriptWords: Array<TranscriptWord> = [];
    let earliestStartSeconds = 0;

    for (const word of words) {
        const chunkWord = toChunkWord(word, earliestStartSeconds);

        // An empty word is dropped, so it must not push the next one later either.
        if (chunkWord.text.length === 0) {
            continue;
        }

        earliestStartSeconds = chunkWord.endSeconds;
        transcriptWords.push({
            text: chunkWord.text,
            startSeconds: chunkWord.startSeconds + offsetSeconds,
            endSeconds: chunkWord.endSeconds + offsetSeconds,
        });
    }

    return transcriptWords;
}

/** The video's own choice wins, "" (detect automatically) included; null is a video from before 0002. */
function resolveLanguage(videoLanguage: string | null): string {
    if (videoLanguage !== null) {
        return videoLanguage;
    }

    const environment = getEnvironment();
    return environment.WHISPER_LANGUAGE.trim();
}

export function toChunkTranscription(response: unknown, offsetSeconds: number): ChunkTranscription {
    const result = whisperResponseSchema.safeParse(response);

    if (result.success === false) {
        throw new UserFacingError(TRANSCRIPTION_FAILED_MESSAGE, {
            cause: new WhisperResponseError(),
        });
    }

    const verified = result.data;

    return {
        language: verified.language ?? null,
        words: toTranscriptWords(verified.words, offsetSeconds),
    };
}

export async function transcribeAudioChunk(
    chunk: AudioChunk,
    videoLanguage: string | null,
    signal: AbortSignal,
): Promise<ChunkTranscription> {
    const environment = getEnvironment();
    const client = getWhisperClient();
    const audio = await toFile(await openAsBlob(chunk.absolutePath), "audio.wav");
    const transcription = await Effect.runPromise(
        Effect.tryPromise({
            try: () =>
                client.audio.transcriptions.create(
                    {
                        file: audio,
                        model: environment.WHISPER_MODEL,
                        response_format: "verbose_json",
                        timestamp_granularities: ["word"],
                        ...toLanguageOption(resolveLanguage(videoLanguage)),
                    },
                    {
                        signal,
                        timeout: CHUNK_REQUEST_TIMEOUT_MILLISECONDS,
                        maxRetries: CHUNK_REQUEST_MAX_RETRIES,
                    },
                ),
            catch: toUserFacingError,
        }),
    );

    return toChunkTranscription(transcription, chunk.offsetSeconds);
}
