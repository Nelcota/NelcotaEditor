import { addDays, addMonths } from "date-fns";
import { eq, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { z } from "zod";
import type { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { subscriptions } from "#/modules/billing/billing.schema";
import { UnmatchedAsaasEventError } from "#/modules/billing/model/billing-errors";
import { ACCESS_GRACE_DAYS } from "#/modules/billing/model/subscription-plan";
import type { SubscriptionStatus } from "#/modules/billing/model/subscription-plan";
import { logger } from "#/shared/server/logger.server";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Only the fields we act on; Asaas adds fields over time and those are ignored. */
export const asaasEventSchema = z.object({
    id: z.string().trim().min(1),
    event: z.string().trim().min(1),
    // Read leniently: a date in an unexpected format must not refuse the whole event.
    dateCreated: z.string().nullish(),
    checkout: z.object({ id: z.string().min(1) }).optional(),
    subscription: z
        .object({
            id: z.string().min(1),
            checkoutSession: z.string().nullish(),
            externalReference: z.string().nullish(),
        })
        .optional(),
    payment: z
        .object({
            subscription: z.string().nullish(),
            checkoutSession: z.string().nullish(),
            externalReference: z.string().nullish(),
            dueDate: z.iso.date(),
        })
        .optional(),
});

export type AsaasEvent = z.infer<typeof asaasEventSchema>;

interface SubscriptionLink {
    subscriptionId: string | null;
    checkoutId: string | null;
    userId: string | null;
}

/** Finds the row an event is about: by Asaas subscription, then by checkout, then by our user id. */
async function findRowId(transaction: Transaction, link: SubscriptionLink): Promise<string | null> {
    const conditions: Array<SQL> = [];

    if (link.subscriptionId !== null) {
        conditions.push(eq(subscriptions.asaasSubscriptionId, link.subscriptionId));
    }

    if (link.checkoutId !== null) {
        conditions.push(eq(subscriptions.checkoutId, link.checkoutId));
    }

    // Our user id only claims a row that is not tied to another Asaas subscription yet. It also
    // matches after a newer checkout replaced the one the person paid, so that payment still counts.
    if (link.userId !== null) {
        conditions.push(
            sql`${subscriptions.userId} = ${link.userId} and ${subscriptions.asaasSubscriptionId} is null`,
        );
    }

    for (const condition of conditions) {
        const [row] = await transaction
            .select({ id: subscriptions.id })
            .from(subscriptions)
            .where(condition)
            .for("update");

        if (row !== undefined) {
            return row.id;
        }
    }

    return null;
}

/** Extends access to `until`, never shortening what an earlier payment gave. */
function extendAccess(until: Date): SQL {
    return sql`greatest(${subscriptions.paidUntil}, ${until.toISOString()}::timestamptz)`;
}

function oneMonthFrom(start: Date): Date {
    return addDays(addMonths(start, 1), ACCESS_GRACE_DAYS);
}

interface RowUpdate {
    asaasSubscriptionId?: string;
    status?: SubscriptionStatus | SQL;
    paidUntil?: Date | SQL;
}

interface RowLookup {
    link: SubscriptionLink;
    update: RowUpdate;
    pendingOnly?: boolean;
    isTerminal?: boolean;
}

async function hasAccount(transaction: Transaction, userId: string): Promise<boolean> {
    const [account] = await transaction
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, userId));
    return account !== undefined;
}

/**
 * An event that arrives before its row is linked is refused, so Asaas delivers it again. Events
 * of a deleted account never find a row, so they are dropped instead of failing forever.
 */
async function assertEventCanWait(transaction: Transaction, lookup: RowLookup): Promise<void> {
    const userId = lookup.link.userId;

    if (lookup.isTerminal === true) {
        return;
    }

    if (userId !== null && (await hasAccount(transaction, userId)) === false) {
        logger.warn({ userId }, "Asaas event of a deleted account dropped");
        return;
    }

    throw new UnmatchedAsaasEventError();
}

async function updateRow(transaction: Transaction, lookup: RowLookup): Promise<void> {
    const rowId = await findRowId(transaction, lookup.link);

    if (rowId === null) {
        await assertEventCanWait(transaction, lookup);
        return;
    }

    let condition = eq(subscriptions.id, rowId);

    if (lookup.pendingOnly === true) {
        condition = sql`${condition} and ${subscriptions.status} = 'pending' and ${subscriptions.asaasSubscriptionId} is null`;
    }

    await transaction.update(subscriptions).set(lookup.update).where(condition);
}

function applyCheckoutPaid(transaction: Transaction, event: AsaasEvent, now: Date): Promise<void> {
    const checkout = event.checkout;

    if (checkout === undefined) {
        return Promise.resolve();
    }

    return updateRow(transaction, {
        link: { subscriptionId: null, checkoutId: checkout.id, userId: null },
        update: {
            status: sql`case when ${subscriptions.status} = 'canceled' and ${subscriptions.asaasSubscriptionId} is not null then 'canceled' else 'active' end`,
            // Someone coming back before their paid days end is charged only when they end, so
            // the checkout adds no days; that first charge extends the access.
            paidUntil: sql`case when ${subscriptions.paidUntil} > ${now.toISOString()}::timestamptz then ${subscriptions.paidUntil} else ${oneMonthFrom(now).toISOString()}::timestamptz end`,
        },
        // The payment events of the same checkout carry our user id and grant the access too, so
        // a checkout that a newer one replaced, or of a deleted account, is not waited for.
        isTerminal: true,
    });
}

function applyCheckoutClosed(transaction: Transaction, event: AsaasEvent): Promise<void> {
    const checkout = event.checkout;

    if (checkout === undefined) {
        return Promise.resolve();
    }

    return updateRow(transaction, {
        link: { subscriptionId: null, checkoutId: checkout.id, userId: null },
        update: { status: "canceled" },
        pendingOnly: true,
        isTerminal: true,
    });
}

function applySubscriptionCreated(transaction: Transaction, event: AsaasEvent): Promise<void> {
    const subscription = event.subscription;

    if (subscription === undefined) {
        return Promise.resolve();
    }

    return updateRow(transaction, {
        link: {
            subscriptionId: subscription.id,
            checkoutId: subscription.checkoutSession ?? null,
            userId: subscription.externalReference ?? null,
        },
        update: {
            asaasSubscriptionId: subscription.id,
            // Someone coming back with paid days left is renewing again, though no charge ran yet.
            status: sql`case when ${subscriptions.status} = 'pending' and ${subscriptions.paidUntil} > now() then 'active' else ${subscriptions.status} end`,
        },
    });
}

function applySubscriptionEnded(transaction: Transaction, event: AsaasEvent): Promise<void> {
    const subscription = event.subscription;

    if (subscription === undefined) {
        return Promise.resolve();
    }

    return updateRow(transaction, {
        link: { subscriptionId: subscription.id, checkoutId: null, userId: null },
        update: { status: "canceled" },
        isTerminal: true,
    });
}

function toPaymentLink(event: AsaasEvent): SubscriptionLink | null {
    const payment = event.payment;

    if (
        payment === undefined ||
        payment.subscription === undefined ||
        payment.subscription === null
    ) {
        return null;
    }

    return {
        subscriptionId: payment.subscription,
        checkoutId: payment.checkoutSession ?? null,
        userId: payment.externalReference ?? null,
    };
}

function preserveCanceledStatus(status: SubscriptionStatus): SQL {
    return sql`case when ${subscriptions.status} = 'canceled' then 'canceled' else ${status} end`;
}

function applyPaymentPaid(transaction: Transaction, event: AsaasEvent): Promise<void> {
    const link = toPaymentLink(event);
    const payment = event.payment;

    if (link === null || payment === undefined || link.subscriptionId === null) {
        return Promise.resolve();
    }

    return updateRow(transaction, {
        link,
        update: {
            asaasSubscriptionId: link.subscriptionId,
            status: preserveCanceledStatus("active"),
            paidUntil: extendAccess(oneMonthFrom(new Date(payment.dueDate))),
        },
    });
}

/**
 * A card payment is received weeks after PAYMENT_CONFIRMED already gave its access. By then the
 * person may have cancelled and come back, so it never claims a row through the user id (that
 * would tie the row to the old, stopped subscription), and an unmatched one is not waited for.
 */
function applyPaymentReceived(transaction: Transaction, event: AsaasEvent): Promise<void> {
    const link = toPaymentLink(event);
    const payment = event.payment;

    if (link === null || payment === undefined || link.subscriptionId === null) {
        return Promise.resolve();
    }

    return updateRow(transaction, {
        link: { ...link, userId: null },
        update: {
            status: preserveCanceledStatus("active"),
            paidUntil: extendAccess(oneMonthFrom(new Date(payment.dueDate))),
        },
        isTerminal: true,
    });
}

function applyPaymentOverdue(transaction: Transaction, event: AsaasEvent): Promise<void> {
    const link = toPaymentLink(event);

    if (link === null) {
        return Promise.resolve();
    }

    return updateRow(transaction, { link, update: { status: preserveCanceledStatus("overdue") } });
}

function applyPaymentReversed(
    transaction: Transaction,
    event: AsaasEvent,
    now: Date,
): Promise<void> {
    const link = toPaymentLink(event);

    if (link === null) {
        return Promise.resolve();
    }

    return updateRow(transaction, {
        link,
        update: { status: "canceled", paidUntil: now },
        isTerminal: true,
    });
}

const REVERSAL_EVENTS: ReadonlySet<string> = new Set([
    "PAYMENT_REFUNDED",
    "PAYMENT_CHARGEBACK_REQUESTED",
]);

/** A refund or chargeback ends the subscription here, so Asaas must stop renewing it too. */
export function findSubscriptionToStop(event: AsaasEvent): string | null {
    const link = toPaymentLink(event);

    if (REVERSAL_EVENTS.has(event.event) === false || link === null) {
        return null;
    }

    return link.subscriptionId;
}

type EventHandler = (transaction: Transaction, event: AsaasEvent, now: Date) => Promise<void>;

const EVENT_HANDLERS: Readonly<Record<string, EventHandler>> = {
    CHECKOUT_PAID: applyCheckoutPaid,
    CHECKOUT_CANCELED: applyCheckoutClosed,
    CHECKOUT_EXPIRED: applyCheckoutClosed,
    SUBSCRIPTION_CREATED: applySubscriptionCreated,
    SUBSCRIPTION_DELETED: applySubscriptionEnded,
    SUBSCRIPTION_INACTIVATED: applySubscriptionEnded,
    PAYMENT_CONFIRMED: applyPaymentPaid,
    PAYMENT_RECEIVED: applyPaymentReceived,
    PAYMENT_OVERDUE: applyPaymentOverdue,
    PAYMENT_REFUNDED: applyPaymentReversed,
    PAYMENT_CHARGEBACK_REQUESTED: applyPaymentReversed,
};

/** Applies one Asaas event to the subscription it is about; other events change nothing. */
export async function applyAsaasEvent(
    transaction: Transaction,
    event: AsaasEvent,
    now: Date,
): Promise<void> {
    const handler = EVENT_HANDLERS[event.event];

    if (handler === undefined || Object.hasOwn(EVENT_HANDLERS, event.event) === false) {
        return;
    }

    await handler(transaction, event, now);
}
