import { hasSubscriberAccess } from "#/modules/billing/server/subscription-queries.server";
import { getEnvironment } from "#/shared/server/env.server";

export async function hasEditorAccess(userId: string): Promise<boolean> {
    if (userId.trim().length === 0) {
        return false;
    }

    if (getEnvironment().HUBLA_PRODUCT_ID === undefined) {
        return true;
    }

    return await hasSubscriberAccess(userId);
}
