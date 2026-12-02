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
const SANDBOX_API_HOST = "api-sandbox.asaas.com";
const HTTP_NOT_FOUND = 404;
const CHECKOUT_PATH = "/checkoutSession/show";
const UNAVAILABLE_MESSAGE = "A assinatura não está disponível agora. Tente de novo mais tarde.";

const checkoutResponseSchema = z.object({ id: z.string().trim().min(1) });
const checkoutPaymentsSchema = z.object({
    data: z.array(z.object({ subscription: z.string().trim().min(1).nullish() })),
});

export interface AsaasCheckoutRequest {
    /** Ours, so the subscription and its charges can be traced back to the person. */
    externalReference: string;
    valueInReais: number;
    itemName: string;
    /** YYYY-MM-DD, the day of the first charge. */
    firstDueDate: string;
    successUrl: string;
    cancelUrl: string;
    minutesToExpire: number;
}

export interface AsaasCheckout {
    id: string;
    link: string;
}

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

/** Asaas returns a checkout identifier; only the configured environment selects the payment host. */
export function buildAsaasCheckoutLink(checkoutId: string): string {
    const apiHost = new URL(getEnvironment().ASAAS_API_URL).hostname;
    let checkoutOrigin = "https://asaas.com";

    if (apiHost === SANDBOX_API_HOST) {
        checkoutOrigin = "https://sandbox.asaas.com";
    }

    const url = new URL(CHECKOUT_PATH, checkoutOrigin);
    url.searchParams.set("id", checkoutId);
    return url.toString();
}

/** Opens Asaas's hosted page that takes the card and starts the monthly subscription. */
export async function createAsaasCheckout(request: AsaasCheckoutRequest): Promise<AsaasCheckout> {
    const response = await callAsaas("create checkout", "/v3/checkouts", {
        method: "POST",
        body: JSON.stringify({
            billingTypes: ["CREDIT_CARD"],
            chargeTypes: ["RECURRENT"],
            minutesToExpire: request.minutesToExpire,
            externalReference: request.externalReference,
            callback: {
                successUrl: request.successUrl,
                cancelUrl: request.cancelUrl,
                expiredUrl: request.cancelUrl,
            },
            items: [{ name: request.itemName, quantity: 1, value: request.valueInReais }],
            subscription: { cycle: "MONTHLY", nextDueDate: request.firstDueDate },
        }),
    });
    const checkout = checkoutResponseSchema.parse(await response.json());
    return { id: checkout.id, link: buildAsaasCheckoutLink(checkout.id) };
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
