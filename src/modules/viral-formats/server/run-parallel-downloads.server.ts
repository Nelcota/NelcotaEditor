import { runLanesToTheEnd } from "#/modules/processing/server/run-lanes-to-the-end.server";

/** Enough to overlap the slow start of each transfer without crowding the worker's link. */
const PARALLEL_DOWNLOADS = 3;

/**
 * Runs the downloads three at a time. The first failure stops the others, and the failure is only
 * thrown once they have all stopped, since the caller removes the folder they write into.
 */
export async function runParallelDownloads<Item>(
    items: ReadonlyArray<Item>,
    signal: AbortSignal,
    download: (item: Item, signal: AbortSignal) => Promise<void>,
): Promise<void> {
    const siblingFailure = new AbortController();
    const downloadSignal = AbortSignal.any([signal, siblingFailure.signal]);

    await runLanesToTheEnd(items, PARALLEL_DOWNLOADS, async (item): Promise<void> => {
        try {
            await download(item, downloadSignal);
        } catch (error) {
            siblingFailure.abort();
            throw error;
        }
    });
}
