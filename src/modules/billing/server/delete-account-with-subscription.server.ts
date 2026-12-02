import { stopSubscriptionRenewal } from "#/modules/billing/server/cancel-subscription.server";
import { withSubscriptionChange } from "#/modules/billing/server/with-subscription-change.server";
import {
    assertAccountDeletionAllowed,
    deleteAccountWithFiles,
} from "#/modules/video-records/server/delete-user-videos.server";

/** Keep the local subscription until Asaas has accepted the cancellation. */
export async function deleteAccountWithSubscription(userId: string): Promise<boolean> {
    return await withSubscriptionChange(userId, async (database) => {
        await assertAccountDeletionAllowed(userId, database);
        await stopSubscriptionRenewal(database, userId, true);
        return await deleteAccountWithFiles(userId, database);
    });
}
