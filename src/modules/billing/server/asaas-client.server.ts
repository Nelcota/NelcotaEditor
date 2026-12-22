import * as Effect from "effect/Effect";
import { requestWithDeadline } from "#/shared/server/request-with-deadline.server";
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

function callAsaas(
    operation: string,
    path: string,
    init: RequestInit,
): Effect.Effect<Response, unknown> {
    const request = requestWithDeadline(
        new URL(path, getEnvironment().ASAAS_API_URL),
        {
            ...init,
            headers: {
                "Content-Type": "application/json",
                "User-Agent": USER_AGENT,
                access_token: readApiKey(),
            },
        },
        REQUEST_TIMEOUT_MILLISECONDS,
    );
    return Effect.flatMap(request, (response) => {
        if (response.ok === false) {
            return Effect.fail(new AsaasRequestError(operation, response.status));
        }

        return Effect.succeed(response);
    });
}

async function stopAsaasRenewal(operation: string, path: string, method: string): Promise<void> {
    await Effect.runPromise(
        callAsaas(operation, path, { method }).pipe(
            Effect.catchIf(
                (error) => error instanceof AsaasRequestError && error.status === HTTP_NOT_FOUND,
                () => Effect.void,
            ),
        ),
    );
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
    const response = await Effect.runPromise(
        callAsaas("list checkout payments", `/v3/payments?${query}`, {
            method: "GET",
        }),
    );
    const result = checkoutPaymentsSchema.safeParse(await response.json());
    if (result.success === false) {
        throw result.error;
    }

    const payments = result.data.data;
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
