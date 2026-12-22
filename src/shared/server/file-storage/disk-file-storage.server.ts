import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import { withTemporaryFile } from "#/shared/server/file-storage/with-temporary-file.server";
import { randomUUID } from "node:crypto";
import { createReadStream, createWriteStream, openAsBlob } from "node:fs";
import { link, mkdir, open, rename, rm } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { measureFileBytes } from "#/shared/server/directory-size.server";
import type {
    FileStorage,
    ReadFileStartOptions,
    ServedFile,
    TransferOptions,
} from "#/shared/server/file-storage/file-storage";
import { respondWithFileRange } from "#/shared/server/serve-file-range.server";
import { resolveStoragePath } from "#/shared/server/storage.server";

const PARTIAL_FILE_SUFFIX = ".partial";

export class StoredFileExistsError extends Error {
    constructor(key: string, options: ErrorOptions) {
        super(`A file is already stored at ${key}`, options);
        this.name = "StoredFileExistsError";
    }
}

type PublishPartialFile = (partialPath: string, absolutePath: string) => Promise<void>;

function replaceTarget(partialPath: string, absolutePath: string): Promise<void> {
    return rename(partialPath, absolutePath);
}

function isAlreadyExistsError(error: unknown): boolean {
    return error instanceof Error && "code" in error && error.code === "EEXIST";
}

/** A hard link fails when the target exists, so whoever finishes first keeps the file. */
function createKeepingExistingTarget(key: string): PublishPartialFile {
    return async (partialPath, absolutePath) => {
        try {
            await link(partialPath, absolutePath);
        } catch (error) {
            if (isAlreadyExistsError(error) === true) {
                throw new StoredFileExistsError(key, { cause: error });
            }

            throw error;
        }
    };
}

/**
 * Writes to a partial file next to the target and publishes it at the end, so a reader never sees
 * half a file and a failure leaves nothing behind. Each write has its own partial file, so two
 * writes of the same key never mix their bytes.
 */
async function writeAtomically(
    key: string,
    write: (partialPath: string) => Promise<void>,
    publish: PublishPartialFile = replaceTarget,
): Promise<string> {
    const absolutePath = resolveStoragePath(key);
    const partialPath = `${absolutePath}.${randomUUID()}${PARTIAL_FILE_SUFFIX}`;

    await mkdir(path.dirname(absolutePath), { recursive: true });

    await withTemporaryFile(partialPath, async () => {
        await write(partialPath);
        await publish(partialPath, absolutePath);
    });

    return absolutePath;
}

/**
 * Streamed instead of copied in one call, so a cancelled run stops a multi-gigabyte copy.
 * copyFile cannot be stopped once started, but it is faster (it can use copy_file_range or a
 * reflink): about 0.3 to 0.8 s per GB against 1.5 to 4.5 s streamed, measured with Bun on Linux and
 * Windows. A few seconds on a large source is worth a cancel that takes effect right away.
 */
async function storeLocalFile(
    key: string,
    localPath: string,
    options: TransferOptions = {},
): Promise<number> {
    const absolutePath = await writeAtomically(key, (partialPath) =>
        pipeline(createReadStream(localPath), createWriteStream(partialPath), {
            signal: options.signal,
        }),
    );

    return measureFileBytes(absolutePath);
}

async function writeStreamToFile(
    stream: ReadableStream<Uint8Array>,
    absolutePath: string,
): Promise<number> {
    return Effect.runPromise(
        Effect.acquireUseRelease(
            attempt(() => open(absolutePath, "w")),
            (fileHandle) =>
                attempt(async () => {
                    let writtenBytes = 0;
                    for await (const chunk of stream) {
                        await fileHandle.write(chunk);
                        writtenBytes += chunk.byteLength;
                    }
                    return writtenBytes;
                }),
            (fileHandle) => attempt(() => fileHandle.close()),
        ),
    );
}

/** Writes chunk by chunk, so multi-gigabyte uploads never sit in memory. */
async function storeStream(key: string, stream: ReadableStream<Uint8Array>): Promise<number> {
    let writtenBytes = 0;

    await writeAtomically(key, async (partialPath) => {
        writtenBytes = await writeStreamToFile(stream, partialPath);
    });

    return writtenBytes;
}

/**
 * Like storeStream, but refuses to replace a file already stored under the key, as the signed
 * upload links of a remote store do: a slow second upload must never swap the file of one already
 * confirmed. Throws StoredFileExistsError and keeps the existing file.
 */
export async function storeStreamKeepingExisting(
    key: string,
    stream: ReadableStream<Uint8Array>,
): Promise<number> {
    let writtenBytes = 0;

    await writeAtomically(
        key,
        async (partialPath) => {
            writtenBytes = await writeStreamToFile(stream, partialPath);
        },
        createKeepingExistingTarget(key),
    );

    return writtenBytes;
}

/** Nothing outside the app can write to this disk, so uploads go through the app. */
function createUploadUrl(): Promise<string | null> {
    return Promise.resolve(null);
}

/** The file is already on this disk, so ffmpeg reads it in place; nothing is copied. */
function getLocalFile(key: string): Promise<string> {
    return Promise.resolve(resolveStoragePath(key));
}

async function readFileStart(key: string, options: ReadFileStartOptions): Promise<Uint8Array> {
    const byteCount = options.byteCount;

    if (Number.isSafeInteger(byteCount) === false || byteCount < 1) {
        throw new RangeError(`Byte count must be a positive integer, got ${byteCount}`);
    }

    return Effect.runPromise(
        Effect.acquireUseRelease(
            attempt(() => open(resolveStoragePath(key), "r")),
            (file) =>
                attempt(async () => {
                    const buffer = new Uint8Array(byteCount);
                    const { bytesRead } = await file.read(buffer, 0, byteCount, 0);
                    return buffer.subarray(0, bytesRead);
                }),
            (file) => attempt(() => file.close()),
        ),
    );
}

async function openFileStream(key: string): Promise<ReadableStream<Uint8Array>> {
    const file = await openAsBlob(resolveStoragePath(key));
    return file.stream();
}

function measureFile(key: string): Promise<number> {
    return measureFileBytes(resolveStoragePath(key));
}

async function deleteFile(key: string): Promise<void> {
    await rm(resolveStoragePath(key), { force: true });
}

async function deleteFolder(prefix: string): Promise<void> {
    await rm(resolveStoragePath(prefix), { recursive: true, force: true });
}

function respondWithFile(request: Request, file: ServedFile): Promise<Response> {
    return respondWithFileRange(request, resolveStoragePath(file.key), file.headers);
}

/** Files under STORAGE_DIR on this machine: development, tests, and a single-server setup. */
export const diskFileStorage: FileStorage = {
    storeLocalFile,
    createUploadUrl,
    storeStream,
    getLocalFile,
    readFileStart,
    openFileStream,
    measureFile,
    deleteFile,
    deleteFolder,
    respondWithFile,
};
