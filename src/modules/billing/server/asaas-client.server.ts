import { z } from "zod";
import {
    AsaasRequestError,
    BillingNotConfiguredError,
} from "#/modules/billing/model/billing-errors";
import { getEnvironment } from "#/shared/server/env.server";
import { logger } from "#/shared/server/logger.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

const REQUEST_TIMEOUT_MILLISECONDS = 15_000;
const USER_AGENT = "EditorOculto/1.0";
const HTTP_NOT_FOUND = 404;
const UNAVAILABLE_MESSAGE = "A assinatura não está disponível agora. Tente de novo mais tarde.";

const checkoutPaymentsSchema = z.object({
    data: z.array(z.object({ subscription: z.string().trim().min(1).nullish() })),
});

function readApiKey(): string {
    const apiKey = getEnvironment().ASAAS_API_KEY;

    if (apiKey === undefined) {
        const cause = new BillingNotConfiguredError("ASAAS_API_KEY");
        logger.error({ error: cause }, "asaas is not configured");
        throw new UserFacingError(UNAVAILABLE_MESSAGE, { cause });
    }

    return apiKey;
}

async function callAsaas(operation: string, path: string, init: RequestInit): Promise<Response> {
    const response = await fetch(new URL(path, getEnvironment().ASAAS_API_URL), {
        ...init,
        headers: {
            "Content-Type": "application/json",
            "User-Agent": USER_AGENT,
            access_token: readApiKey(),
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
    });

    if (response.ok === false) {
        throw new AsaasRequestError(operation, response.status);
    }

    return response;
}

async function stopAsaasRenewal(operation: string, path: string, method: string): Promise<void> {
    try {
        await callAsaas(operation, path, { method });
    } catch (error) {
        if (error instanceof AsaasRequestError && error.status === HTTP_NOT_FOUND) {
            return;
        }

        throw error;
    }
}

/** Stops future charges; charges already paid stay paid. */
export async function deleteAsaasSubscription(subscriptionId: string): Promise<void> {
    await stopAsaasRenewal(
        "delete subscription",
        `/v3/subscriptions/${encodeURIComponent(subscriptionId)}`,
        "DELETE",
    );
}

export async function findAsaasCheckoutSubscription(checkoutId: string): Promise<string | null> {
    const query = new URLSearchParams({ checkoutSession: checkoutId });
    const response = await callAsaas("list checkout payments", `/v3/payments?${query}`, {
        method: "GET",
    });
    const payments = checkoutPaymentsSchema.parse(await response.json()).data;
    return (
        payments.find((payment) => typeof payment.subscription === "string")?.subscription ?? null
    );
}

export async function cancelAsaasCheckout(checkoutId: string): Promise<void> {
    await stopAsaasRenewal(
        "cancel checkout",
        `/v3/checkouts/${encodeURIComponent(checkoutId)}/cancel`,
        "POST",
    );
}
