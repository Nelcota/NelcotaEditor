import { runVideoStorageTransaction } from "#/modules/processing/server/video-storage-transaction.server";

/** The smallest output, so only an account already at its limit is refused. */
const SMALLEST_OUTPUT_BYTES = 1;

/**
 * Refuses a render up front when the account has no room left, instead of after a render of up
 * to two hours whose file would be thrown away. Writes nothing.
 */
export async function assertStorageRoomLeft(userId: string): Promise<void> {
    await runVideoStorageTransaction({ userId, byteDelta: SMALLEST_OUTPUT_BYTES }, async () => {});
}
