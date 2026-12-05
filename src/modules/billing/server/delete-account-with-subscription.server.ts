import { stopSubscriptionRenewal } from "#/modules/billing/server/cancel-subscription.server";
import { withSubscriptionChange } from "#/modules/billing/server/with-subscription-change.server";
import {
    assertAccountDeletionAllowed,
    deleteAccountWithFiles,
} from "#/modules/video-records/server/delete-user-videos.server";
import { withVideoStartsHeld } from "#/modules/video-records/server/video-start-lock.server";

/**
 * Keep the local subscription until Asaas has accepted the cancellation. No video may start
 * between the check and the delete, or the delete would refuse after billing already stopped.
 */
export async function deleteAccountWithSubscription(userId: string): Promise<boolean> {
    return await withSubscriptionChange(userId, async (database) => {
        return await withVideoStartsHeld(database, userId, async () => {
            await assertAccountDeletionAllowed(userId, database);
            await stopSubscriptionRenewal(database, userId, true);
            return await deleteAccountWithFiles(userId, database);
        });
    });
}
