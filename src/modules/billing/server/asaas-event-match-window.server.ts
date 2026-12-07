import { differenceInMilliseconds } from "date-fns";
import { z } from "zod";
import type { AsaasEvent } from "#/modules/billing/server/apply-asaas-event.server";

/**
 * Asaas retries a failed event for about 13 hours and then pauses the whole queue, so an event
 * that cannot match must stop failing well before that. An hour covers a webhook that arrives
 * just before the checkout it is about is stored.
 */
export const MAX_UNMATCHED_EVENT_AGE_MILLISECONDS = 60 * 60 * 1000;

// Asaas sends local Brazil time with no offset. Brazil has had no daylight saving since 2019, and
// should the clock really be UTC, reading it as -03:00 only makes the wait 3 hours longer.
const ASAAS_DATE_TIME_PATTERN = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/;
const BRAZIL_OFFSET = "-03:00";
const isoDateTimeSchema = z.iso.datetime({ offset: true });

function readEventDate(dateCreated: string | null | undefined): Date | null {
    if (dateCreated === null || dateCreated === undefined) {
        return null;
    }

    const match = ASAAS_DATE_TIME_PATTERN.exec(dateCreated.trim());

    if (match === null) {
        return null;
    }

    const [, date, time] = match;
    const result = isoDateTimeSchema.safeParse(`${date}T${time}${BRAZIL_OFFSET}`);

    if (result.success === false) {
        return null;
    }

    return new Date(result.data);
}

/**
 * Checkouts are opened by this app; subscriptions and payments it started carry the account id
 * or the checkout they came from. An event with none of these was sold some other way.
 */
function hasAppReference(event: AsaasEvent): boolean {
    const { checkout, subscription, payment } = event;

    if (checkout !== undefined) {
        return true;
    }

    const references = [
        subscription?.externalReference,
        subscription?.checkoutSession,
        payment?.externalReference,
        payment?.checkoutSession,
    ];

    return references.some((reference) => typeof reference === "string" && reference.length > 0);
}

/**
 * Whether an event that matched no subscription may still match on a later delivery. Without the
 * event's date its age is unknown, so it keeps waiting.
 */
export function canAsaasEventStillMatch(event: AsaasEvent, now: Date): boolean {
    if (hasAppReference(event) === false) {
        return false;
    }

    const createdAt = readEventDate(event.dateCreated);

    if (createdAt === null) {
        return true;
    }

    return differenceInMilliseconds(now, createdAt) <= MAX_UNMATCHED_EVENT_AGE_MILLISECONDS;
}
