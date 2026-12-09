import { once } from "node:events";
import { describe, expect, it } from "vitest";
import { runParallelDownloads } from "#/modules/viral-formats/server/run-parallel-downloads.server";

class DownloadFailedError extends Error {
    constructor() {
        super("Download failed");
        this.name = "DownloadFailedError";
    }
}

describe("runParallelDownloads", () => {
    it("runs at most three downloads at once", async () => {
        let running = 0;
        let mostAtOnce = 0;

        await runParallelDownloads([1, 2, 3, 4, 5], new AbortController().signal, async () => {
            running += 1;
            mostAtOnce = Math.max(mostAtOnce, running);
            await new Promise((resolve) => setTimeout(resolve, 5));
            running -= 1;
        });

        expect(mostAtOnce).toBe(3);
    });

    it("stops the other downloads on a failure and rejects once they have stopped", async () => {
        const events: Array<string> = [];

        const run = runParallelDownloads(
            ["slow", "broken"],
            new AbortController().signal,
            async (item, signal) => {
                if (item === "broken") {
                    throw new DownloadFailedError();
                }

                await once(signal, "abort");
                events.push("slow download stopped");
            },
        );
        await expect(run).rejects.toThrow(DownloadFailedError);
        events.push("run rejected");

        expect(events).toEqual(["slow download stopped", "run rejected"]);
    });
});
