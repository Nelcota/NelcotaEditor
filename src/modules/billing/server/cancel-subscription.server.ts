import { addMinutes } from "date-fns";
import { eq } from "drizzle-orm";
import type { db } from "#/db/database.server";
import { subscriptions } from "#/modules/billing/billing.schema";
import { AsaasRequestError } from "#/modules/billing/model/billing-errors";
import { CHECKOUT_PAYMENT_LAG_MINUTES } from "#/modules/billing/model/subscription-plan";
import {
    cancelAsaasCheckout,
    deleteAsaasSubscription,
    findAsaasCheckoutSubscription,
} from "#/modules/billing/server/asaas-client.server";
import { withSubscriptionChange } from "#/modules/billing/server/with-subscription-change.server";
import { logger } from "#/shared/server/logger.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

const NOTHING_TO_CANCEL_MESSAGE = "Você não tem uma assinatura ativa para cancelar.";
const WAITING_FOR_PAYMENT_MESSAGE =
    "O pagamento ainda está sendo confirmado. Tente novamente em instantes.";
const HTTP_BAD_REQUEST = 400;

type CancellationDatabase = Pick<typeof db, "select" | "update">;
type Subscription = typeof subscriptions.$inferSelect;

async function tryCancelCheckout(checkoutId: string): Promise<boolean> {
    try {
        await cancelAsaasCheckout(checkoutId);
        return true;
    } catch (error) {
        if (error instanceof AsaasRequestError && error.status === HTTP_BAD_REQUEST) {
            return false;
        }

        throw error;
    }
}

/** Returns the Asaas subscription that was stopped, or null when only an unpaid checkout was. */
async function stopCheckoutOrSubscription(row: Subscription): Promise<string | null> {
    const { asaasSubscriptionId, checkoutId, checkoutExpiresAt, status } = row;

    if (asaasSubscriptionId !== null) {
        await deleteAsaasSubscription(asaasSubscriptionId);
        return asaasSubscriptionId;
    }

    if ((status === "pending" || status === "canceled") && (await tryCancelCheckout(checkoutId))) {
        return null;
    }

    const subscriptionId = await findAsaasCheckoutSubscription(checkoutId);

    if (subscriptionId !== null) {
        await deleteAsaasSubscription(subscriptionId);
        return subscriptionId;
    }

    const paymentMayStillShow = addMinutes(checkoutExpiresAt, CHECKOUT_PAYMENT_LAG_MINUTES);

    if ((status !== "pending" && status !== "canceled") || paymentMayStillShow > new Date()) {
        throw new UserFacingError(WAITING_FOR_PAYMENT_MESSAGE);
    }

    return null;
}

/** The caller holds the account's billing lock until the account or subscription change commits. */
export async function stopSubscriptionRenewal(
    database: CancellationDatabase,
    userId: string,
    isDeletingAccount = false,
): Promise<boolean> {
    const [row] = await database
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.userId, userId));

    if (row === undefined || (isDeletingAccount === false && row.status === "canceled")) {
        return false;
    }

    const stoppedSubscriptionId = await stopCheckoutOrSubscription(row);
    // Keeping the id lets a late CHECKOUT_PAID see that this paid checkout was canceled.
    await database
        .update(subscriptions)
        .set({ status: "canceled", asaasSubscriptionId: stoppedSubscriptionId ?? undefined })
        .where(eq(subscriptions.id, row.id));
    logger.info({ userId }, "Subscription canceled");
    return true;
}

/** Stops the monthly charges at Asaas; the days already paid keep their access. */
export async function cancelSubscription(userId: string): Promise<void> {
    await withSubscriptionChange(userId, async (database) => {
        if ((await stopSubscriptionRenewal(database, userId)) === false) {
            throw new UserFacingError(NOTHING_TO_CANCEL_MESSAGE);
        }
    });
}
