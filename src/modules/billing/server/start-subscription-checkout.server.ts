import { addMinutes } from "date-fns";
import { and, eq, sql } from "drizzle-orm";
import type { db } from "#/db/database.server";
import { subscriptions } from "#/modules/billing/billing.schema";
import {
    CENTS_PER_REAL,
    CHECKOUT_LIFETIME_MINUTES,
    CHECKOUT_PAYMENT_LAG_MINUTES,
    SUBSCRIPTION_ITEM_NAME,
    SUBSCRIPTION_PRICE_CENTS,
} from "#/modules/billing/model/subscription-plan";
import { findNextChargeDate, hasPaidAccess } from "#/modules/billing/model/subscription-view";
import {
    buildAsaasCheckoutLink,
    cancelAsaasCheckout,
    createAsaasCheckout,
    findAsaasCheckoutSubscription,
} from "#/modules/billing/server/asaas-client.server";
import { withSubscriptionChange } from "#/modules/billing/server/with-subscription-change.server";
import { hasHublaAccess } from "#/modules/billing/server/hubla-purchases.server";
import { InvalidEnvironmentError, getEnvironment } from "#/shared/server/env.server";
import { logger } from "#/shared/server/logger.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

const RETURN_PATH = "/formats";
const ALREADY_SUBSCRIBED_MESSAGE =
    "Você já tem uma assinatura. Confira o pagamento em Formatos Virais.";
const PAYMENT_MAY_BE_CONFIRMING_MESSAGE =
    "Seu último pagamento ainda pode estar sendo confirmado. Tente de novo em alguns minutos.";
const BRAZIL_DATE_FORMAT = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

type CheckoutDatabase = Pick<typeof db, "select" | "insert" | "update">;
type Subscription = typeof subscriptions.$inferSelect;

function readAppOrigin(): string {
    const appUrl = getEnvironment().BETTER_AUTH_URL;

    if (appUrl === undefined) {
        throw new InvalidEnvironmentError(["BETTER_AUTH_URL"]);
    }

    return new URL(appUrl).origin;
}

async function reuseExistingCheckout(current: Subscription, now: Date): Promise<string | null> {
    const { status, asaasSubscriptionId, checkoutId, checkoutExpiresAt } = current;

    if (status === "active" || status === "overdue") {
        throw new UserFacingError(ALREADY_SUBSCRIBED_MESSAGE);
    }

    // Someone who cancelled may come back while paid days remain; the charges start when they end.
    if (status === "canceled") {
        return null;
    }

    if (asaasSubscriptionId !== null) {
        throw new UserFacingError(ALREADY_SUBSCRIBED_MESSAGE);
    }

    if (checkoutExpiresAt > now) {
        return buildAsaasCheckoutLink(checkoutId);
    }

    // A payer can finish just before expiration while the payment webhook is still in flight.
    if ((await findAsaasCheckoutSubscription(checkoutId)) !== null) {
        throw new UserFacingError(ALREADY_SUBSCRIBED_MESSAGE);
    }

    // Asaas may not list that payment yet; a second checkout now could charge the person twice.
    if (addMinutes(checkoutExpiresAt, CHECKOUT_PAYMENT_LAG_MINUTES) > now) {
        throw new UserFacingError(PAYMENT_MAY_BE_CONFIRMING_MESSAGE);
    }

    return null;
}

/** Today, or for someone coming back after cancelling, the day the paid month runs out. */
function findFirstChargeDate(previous: Subscription | undefined, now: Date): Date {
    const paidUntil = previous?.paidUntil ?? null;

    if (paidUntil === null || hasPaidAccess(paidUntil, now) === false) {
        return now;
    }

    return findNextChargeDate(paidUntil, now);
}

async function createAndStoreCheckout(
    database: CheckoutDatabase,
    userId: string,
    previous: Subscription | undefined,
): Promise<string> {
    const returnUrl = new URL(RETURN_PATH, readAppOrigin()).toString();
    const checkout = await createAsaasCheckout({
        externalReference: userId,
        valueInReais: SUBSCRIPTION_PRICE_CENTS / CENTS_PER_REAL,
        itemName: SUBSCRIPTION_ITEM_NAME,
        firstDueDate: BRAZIL_DATE_FORMAT.format(findFirstChargeDate(previous, new Date())),
        successUrl: returnUrl,
        cancelUrl: returnUrl,
        minutesToExpire: CHECKOUT_LIFETIME_MINUTES,
    });
    const checkoutFields = {
        checkoutId: checkout.id,
        checkoutExpiresAt: addMinutes(new Date(), CHECKOUT_LIFETIME_MINUTES),
        asaasSubscriptionId: null,
        status: "pending" as const,
    };

    try {
        await storeCheckout(database, { userId, ...checkoutFields }, previous);
    } catch (error) {
        await cancelUnpublishedCheckout(checkout.id);
        throw error;
    }

    logger.info({ userId }, "Subscription checkout opened");
    return checkout.link;
}

async function storeCheckout(
    database: CheckoutDatabase,
    fields: Pick<
        typeof subscriptions.$inferInsert,
        "userId" | "checkoutId" | "checkoutExpiresAt" | "asaasSubscriptionId" | "status"
    >,
    previous: Subscription | undefined,
): Promise<void> {
    if (previous === undefined) {
        await database.insert(subscriptions).values(fields);
        return;
    }

    // An Asaas webhook can change the old checkout while the provider creates the new one; a
    // payment always changes its status or subscription, so the update then matches nothing.
    const rows = await database
        .update(subscriptions)
        .set(fields)
        .where(
            and(
                eq(subscriptions.id, previous.id),
                eq(subscriptions.checkoutId, previous.checkoutId),
                eq(subscriptions.status, previous.status),
                sql`${subscriptions.asaasSubscriptionId} is not distinct from ${previous.asaasSubscriptionId}::text`,
            ),
        )
        .returning({ id: subscriptions.id });

    if (rows.length === 0) {
        throw new UserFacingError(ALREADY_SUBSCRIBED_MESSAGE);
    }
}

async function cancelUnpublishedCheckout(checkoutId: string): Promise<void> {
    try {
        await cancelAsaasCheckout(checkoutId);
    } catch (error) {
        logger.error({ checkoutId, error }, "Could not cancel an unpublished checkout");
    }
}

/** Reuses an unpaid checkout instead of opening another payable link for the same account. */
export async function startSubscriptionCheckout(userId: string): Promise<string> {
    if ((await hasHublaAccess(userId)) === true) {
        throw new UserFacingError("Seu acesso pela Hubla já está ativo.");
    }

    return await withSubscriptionChange(userId, async (database) => {
        const [current] = await database
            .select()
            .from(subscriptions)
            .where(eq(subscriptions.userId, userId));
        const checkoutUrl = await reuseCheckoutIfPresent(current);

        if (checkoutUrl !== null) {
            return checkoutUrl;
        }

        return await createAndStoreCheckout(database, userId, current);
    });
}

async function reuseCheckoutIfPresent(current: Subscription | undefined): Promise<string | null> {
    if (current === undefined) {
        return null;
    }

    return await reuseExistingCheckout(current, new Date());
}
