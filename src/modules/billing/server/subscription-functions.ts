import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "#/modules/auth/server/auth-middleware";
import type { SubscriptionView } from "#/modules/billing/model/subscription-view";
import { cancelSubscription } from "#/modules/billing/server/cancel-subscription.server";
import { hasEditorAccess } from "#/modules/billing/server/editor-access.server";
import {
    hasHublaAccess,
    hasHublaSubscriptionAccess,
} from "#/modules/billing/server/hubla-purchases.server";
import { findSubscriptionView } from "#/modules/billing/server/subscription-queries.server";

export const getMySubscription = createServerFn({ method: "GET" })
    .middleware([authMiddleware])
    .handler(async ({ context }): Promise<SubscriptionView | null> =>
        findSubscriptionView(context.user.id),
    );

/** Whether a Hubla purchase or subscription paid with this account email gives access. */
export const getMyHublaAccess = createServerFn({ method: "GET" })
    .middleware([authMiddleware])
    .handler(async ({ context }): Promise<boolean> => {
        const userId = context.user.id;

        if ((await hasHublaSubscriptionAccess(userId)) === true) {
            return true;
        }

        return await hasHublaAccess(userId);
    });

/** The same check the editor endpoints run, so the page offers the subscription before a refusal. */
export const getMyEditorAccess = createServerFn({ method: "GET" })
    .middleware([authMiddleware])
    .handler(async ({ context }): Promise<boolean> => await hasEditorAccess(context.user.id));

export const cancelMySubscription = createServerFn({ method: "POST" })
    .middleware([authMiddleware])
    .handler(async ({ context }): Promise<void> => cancelSubscription(context.user.id));
