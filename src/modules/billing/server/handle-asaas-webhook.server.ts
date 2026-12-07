import { db } from "#/db/database.server";
import { asaasWebhookEvents } from "#/modules/billing/billing.schema";
import {
    BillingNotConfiguredError,
    UnmatchedAsaasEventError,
} from "#/modules/billing/model/billing-errors";
import {
    applyAsaasEvent,
    asaasEventSchema,
    findSubscriptionToStop,
} from "#/modules/billing/server/apply-asaas-event.server";
import type { AsaasEvent } from "#/modules/billing/server/apply-asaas-event.server";
import { deleteAsaasSubscription } from "#/modules/billing/server/asaas-client.server";
import { canAsaasEventStillMatch } from "#/modules/billing/server/asaas-event-match-window.server";
import { hasValidAsaasToken } from "#/modules/billing/server/asaas-webhook-token.server";
import {
    HTTP_BAD_REQUEST,
    HTTP_OK,
    HTTP_SERVICE_UNAVAILABLE,
    HTTP_UNAUTHORIZED,
} from "#/shared/server/http-response";
import { logger } from "#/shared/server/logger.server";

function hasValidToken(request: Request): boolean | null {
    try {
        return hasValidAsaasToken(request.headers);
    } catch (error) {
        if (error instanceof BillingNotConfiguredError) {
            logger.error({ error }, "asaas webhook arrived without a configured token");
            return null;
        }

        throw error;
    }
}

async function readEventBody(request: Request): Promise<unknown> {
    try {
        return await request.json();
    } catch {
        // Not JSON: the schema check below refuses it and logs why.
        return null;
    }
}

/**
 * POST /api/webhooks/asaas. Asaas sends no Origin and no cookie, so the shared token is the only
 * proof the event is real. Each event id is applied once, in the same transaction that records it.
 */
export async function handleAsaasWebhook(request: Request): Promise<Response> {
    const isTokenValid = hasValidToken(request);

    if (isTokenValid === null) {
        return new Response(null, { status: HTTP_SERVICE_UNAVAILABLE });
    }

    if (isTokenValid === false) {
        logger.warn("asaas webhook refused: wrong token");
        return new Response(null, { status: HTTP_UNAUTHORIZED });
    }

    const result = asaasEventSchema.safeParse(await readEventBody(request));

    if (result.success === false) {
        logger.warn({ issues: result.error.issues }, "asaas webhook refused: unexpected body");
        return new Response(null, { status: HTTP_BAD_REQUEST });
    }

    const event = result.data;

    if ((await stopReversedSubscription(event)) === false) {
        return new Response(null, { status: HTTP_SERVICE_UNAVAILABLE });
    }

    return await recordAndApplyEvent(event);
}

/**
 * Runs before the event is recorded, outside the transaction: when Asaas cannot stop the renewal
 * now, the event is not recorded and its next delivery tries again. A second stop is harmless.
 */
async function stopReversedSubscription(event: AsaasEvent): Promise<boolean> {
    const subscriptionId = findSubscriptionToStop(event);

    if (subscriptionId === null) {
        return true;
    }

    try {
        await deleteAsaasSubscription(subscriptionId);
        return true;
    } catch (error) {
        logger.error({ eventId: event.id, error }, "Asaas renewal not stopped after a reversal");
        return false;
    }
}

/**
 * The receipt is written on its own because the failed transaction rolled it back; a repeated
 * delivery then finds it and changes nothing.
 */
async function dropUnmatchableEvent(event: AsaasEvent): Promise<Response> {
    await db
        .insert(asaasWebhookEvents)
        .values({ id: event.id, event: event.event })
        .onConflictDoNothing();
    logger.warn({ eventId: event.id, event: event.event }, "Asaas event dropped: no subscription");
    return new Response(null, { status: HTTP_OK });
}

async function recordAndApplyEvent(event: AsaasEvent): Promise<Response> {
    const now = new Date();

    try {
        await db.transaction(async (transaction) => {
            const recorded = await transaction
                .insert(asaasWebhookEvents)
                .values({ id: event.id, event: event.event })
                .onConflictDoNothing()
                .returning({ id: asaasWebhookEvents.id });

            if (recorded.length > 0) {
                await applyAsaasEvent(transaction, event, now);
            }
        });
        return new Response(null, { status: HTTP_OK });
    } catch (error) {
        // Asaas pauses the whole queue after repeated failures, so only an event that may still
        // match asks to be delivered again.
        if (
            error instanceof UnmatchedAsaasEventError &&
            canAsaasEventStillMatch(event, now) === false
        ) {
            return await dropUnmatchableEvent(event);
        }

        if (error instanceof UnmatchedAsaasEventError) {
            // The transaction rolls back the event receipt, so Asaas can deliver it again.
            logger.warn(
                { eventId: event.id, event: event.event },
                "Asaas event awaits a subscription",
            );
            return new Response(null, { status: HTTP_SERVICE_UNAVAILABLE });
        }

        throw error;
    }
}
