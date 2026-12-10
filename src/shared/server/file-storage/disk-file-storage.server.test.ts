import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const storageDirectory = await mkdtemp(path.join(tmpdir(), "nelcota-disk-storage-"));

process.env.DATABASE_URL = "postgres://test:test@127.0.0.1:1/test";
process.env.STORAGE_DIR = storageDirectory;
process.env.WHISPER_URL = "http://127.0.0.1:1";
process.env.WHISPER_MODEL = "test-model";

const { StoredFileExistsError, diskFileStorage, storeStreamKeepingExisting } =
    await import("#/shared/server/file-storage/disk-file-storage.server");
const { StoragePathError } = await import("#/shared/server/storage.server");

class StreamBrokeError extends Error {
    constructor() {
        super("Stream broke");
        this.name = "StreamBrokeError";
    }
}

afterAll(async () => {
    await rm(storageDirectory, { recursive: true, force: true });
});

async function fileExists(absolutePath: string): Promise<boolean> {
    try {
        await access(absolutePath);
        return true;
    } catch {
        return false;
    }
}

function streamOf(...chunks: Array<string>): ReadableStream<Uint8Array> {
    const encoder = new TextEncoder();

    return new ReadableStream({
        start(controller) {
            for (const chunk of chunks) {
                controller.enqueue(encoder.encode(chunk));
            }

            controller.close();
        },
    });
}

function brokenStream(): ReadableStream<Uint8Array> {
    return new ReadableStream({
        start(controller) {
            controller.enqueue(new TextEncoder().encode("half a video"));
        },
        pull() {
            throw new StreamBrokeError();
        },
    });
}

describe("diskFileStorage", () => {
    it("stores a stream under its key and returns its size", async () => {
        const bytes = await diskFileStorage.storeStream(
            "videos/a/source.mp4",
            streamOf("ab", "cd"),
        );

        expect(bytes).toBe(4);
        expect(await readFile(path.join(storageDirectory, "videos/a/source.mp4"), "utf8")).toBe(
            "abcd",
        );
    });

    it("leaves nothing behind when the stream fails", async () => {
        const run = diskFileStorage.storeStream("videos/b/source.mp4", brokenStream());

        await expect(run).rejects.toThrow(StreamBrokeError);
        expect(await readdir(path.join(storageDirectory, "videos/b"))).toEqual([]);
    });

    it("stores a stream under a key that is still free", async () => {
        const bytes = await storeStreamKeepingExisting("videos/f/source.mp4", streamOf("abc"));

        expect(bytes).toBe(3);
        expect(await readFile(path.join(storageDirectory, "videos/f/source.mp4"), "utf8")).toBe(
            "abc",
        );
    });

    it("refuses to replace a stored file and keeps it whole", async () => {
        await storeStreamKeepingExisting("videos/g/source.mp4", streamOf("first"));

        const run = storeStreamKeepingExisting("videos/g/source.mp4", streamOf("second"));

        await expect(run).rejects.toThrow(StoredFileExistsError);
        expect(await readFile(path.join(storageDirectory, "videos/g/source.mp4"), "utf8")).toBe(
            "first",
        );
    });

    it("leaves no partial file behind when it refuses to replace a stored file", async () => {
        await storeStreamKeepingExisting("videos/h/source.mp4", streamOf("first"));

        const run = storeStreamKeepingExisting("videos/h/source.mp4", streamOf("second"));

        await expect(run).rejects.toThrow(StoredFileExistsError);
        expect(await readdir(path.join(storageDirectory, "videos/h"))).toEqual(["source.mp4"]);
    });

    it("keeps the first of two writes of the same free key that run at once", async () => {
        const runs = await Promise.allSettled([
            storeStreamKeepingExisting("videos/i/source.mp4", streamOf("one")),
            storeStreamKeepingExisting("videos/i/source.mp4", streamOf("two")),
        ]);

        const stored = await readFile(path.join(storageDirectory, "videos/i/source.mp4"), "utf8");
        expect(runs.filter((run) => run.status === "fulfilled")).toHaveLength(1);
        expect(["one", "two"]).toContain(stored);
    });

    it("copies a local file in and keeps the original", async () => {
        const localDirectory = await mkdtemp(path.join(tmpdir(), "nelcota-local-"));
        const localFile = path.join(localDirectory, "clip.mp4");
        await writeFile(localFile, "a whole clip");

        const bytes = await diskFileStorage.storeLocalFile("videos/c/clips/clip.mp4", localFile);

        expect(bytes).toBe(12);
        expect(await fileExists(localFile)).toBe(true);
        await rm(localDirectory, { recursive: true, force: true });
    });

    it("stops copying a local file in when the run is cancelled", async () => {
        const localDirectory = await mkdtemp(path.join(tmpdir(), "nelcota-local-"));
        const localFile = path.join(localDirectory, "clip.mp4");
        await writeFile(localFile, "a whole clip");
        const run = diskFileStorage.storeLocalFile("videos/e/clips/clip.mp4", localFile, {
            signal: AbortSignal.abort(),
        });

        await expect(run).rejects.toMatchObject({ name: "AbortError" });
        expect(await fileExists(path.join(storageDirectory, "videos/e/clips/clip.mp4"))).toBe(
            false,
        );
        await rm(localDirectory, { recursive: true, force: true });
    });

    it("reads only the start of a file, or all of a shorter one", async () => {
        await diskFileStorage.storeStream("edit-assets/u/a/a.png", streamOf("header-and-rest"));

        const start = await diskFileStorage.readFileStart("edit-assets/u/a/a.png", {
            byteCount: 6,
        });
        const whole = await diskFileStorage.readFileStart("edit-assets/u/a/a.png", {
            byteCount: 100,
        });

        expect(new TextDecoder().decode(start)).toBe("header");
        expect(new TextDecoder().decode(whole)).toBe("header-and-rest");
    });

    it("streams a whole stored file", async () => {
        await diskFileStorage.storeStream("streams/whole.txt", streamOf("first ", "second"));

        const stream = await diskFileStorage.openFileStream("streams/whole.txt");

        expect(await new Response(stream).text()).toBe("first second");
    });

    it("measures a missing file as 0", async () => {
        expect(await diskFileStorage.measureFile("videos/missing/source.mp4")).toBe(0);
    });

    it("deletes a folder with every file in it", async () => {
        await mkdir(path.join(storageDirectory, "videos/d/clips"), { recursive: true });
        await writeFile(path.join(storageDirectory, "videos/d/clips/one.mp4"), "clip");

        await diskFileStorage.deleteFolder("videos/d");

        expect(await fileExists(path.join(storageDirectory, "videos/d"))).toBe(false);
    });

    it("refuses a key that leaves the storage folder", async () => {
        await expect(diskFileStorage.deleteFolder("../outside")).rejects.toThrow(StoragePathError);
    });

    it("answers 404 for a file that is gone", async () => {
        const request = new Request("http://localhost/api/clips/x/file");

        const response = await diskFileStorage.respondWithFile(request, {
            key: "videos/gone/clip.mp4",
            headers: new Headers(),
            linkLifetimeSeconds: 60,
        });

        expect(response.status).toBe(404);
    });
});
