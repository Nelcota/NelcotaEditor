import { subDays } from "date-fns";
import { ACCESS_GRACE_DAYS } from "#/modules/billing/model/subscription-plan";
import type { SubscriptionStatus } from "#/modules/billing/model/subscription-plan";

/**
 * What the page needs to know about the person's subscription; null when they never opened one.
 * Dates cross as ISO strings.
 */
export interface SubscriptionView {
    status: SubscriptionStatus;
    hasAccess: boolean;
    /** Until when the paid months give access, grace days included; null before any payment. */
    paidUntil: string | null;
    /** The day the next monthly charge falls due; null before any payment. */
    nextChargeOn: string | null;
    /** While the checkout page may still be paid; the page polls until then. */
    checkoutExpiresAt: string;
}

/**
 * The day the paid month ends, when the next charge falls due. During the grace days that day has
 * passed and the charge is still to run, so it is today.
 */
export function findNextChargeDate(paidUntil: Date, now: Date): Date {
    const paidMonthEndsOn = subDays(paidUntil, ACCESS_GRACE_DAYS);

    if (paidMonthEndsOn.getTime() < now.getTime()) {
        return now;
    }

    return paidMonthEndsOn;
}

/** Access comes from what was paid, so a cancelled or late subscription keeps the paid days. */
export function hasPaidAccess(paidUntil: Date | null, now: Date): boolean {
    if (paidUntil === null) {
        return false;
    }

    return paidUntil.getTime() > now.getTime();
}
