import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import * as Exit from "effect/Exit";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";

interface ProcessedVideoFile {
    key: string;
    localPath: string;
    signal: AbortSignal;
}

interface StoredVideoFile {
    bytes: number;
    storageDurationMs: number;
}

/** A file refused by the quota or left without a database row must not stay in storage. */
export async function storeProcessedVideoFile(
    file: ProcessedVideoFile,
    record: (bytes: number) => Promise<void>,
): Promise<StoredVideoFile> {
    const { key, localPath, signal } = file;
    const storage = getFileStorage();
    signal.throwIfAborted();
    const storageStartedAt = performance.now();
    return Effect.runPromise(
        Effect.acquireUseRelease(
            attempt(() => storage.storeLocalFile(key, localPath, { signal })),
            (bytes) =>
                attempt(async () => {
                    const storageDurationMs = Math.round(performance.now() - storageStartedAt);
                    signal.throwIfAborted();
                    await record(bytes);
                    return { bytes, storageDurationMs };
                }),
            (_bytes, exit) => {
                if (Exit.isFailure(exit)) {
                    return attempt(() => storage.deleteFile(key));
                }

                return Effect.void;
            },
        ),
    );
}
