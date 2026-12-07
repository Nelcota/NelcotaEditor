import { createHash, timingSafeEqual } from "node:crypto";
import {
    HUBLA_INVOICE_REFUNDED,
    HUBLA_PAYMENT_SUCCEEDED,
    hublaEnvelopeSchema,
    hublaHeadersSchema,
    hublaPurchaseEventSchema,
} from "#/modules/billing/model/hubla-event";
import { applyHublaPurchase } from "#/modules/billing/server/hubla-purchases.server";
import { getEnvironment } from "#/shared/server/env.server";
import {
    HTTP_BAD_REQUEST,
    HTTP_OK,
    HTTP_SERVICE_UNAVAILABLE,
    HTTP_UNAUTHORIZED,
} from "#/shared/server/http-response";
import { logger } from "#/shared/server/logger.server";

function tokenDigest(value: string): Buffer {
    return createHash("sha256").update(value).digest();
}

async function parseJson(request: Request): Promise<unknown> {
    try {
        return await request.json();
    } catch {
        return null;
    }
}

async function processPurchase(
    request: Request,
    productIds: ReadonlyArray<string>,
): Promise<Response> {
    const body = await parseJson(request);
    const envelope = hublaEnvelopeSchema.safeParse(body);

    if (envelope.success === false) {
        logger.warn("hubla webhook refused: unexpected body");
        return new Response(null, { status: HTTP_BAD_REQUEST });
    }

    const { type } = envelope.data;

    if (type !== HUBLA_PAYMENT_SUCCEEDED && type !== HUBLA_INVOICE_REFUNDED) {
        return new Response(null, { status: HTTP_OK });
    }

    const purchase = hublaPurchaseEventSchema.safeParse(body);

    if (purchase.success === false) {
        logger.warn({ type }, "hubla webhook refused: unexpected purchase body");
        return new Response(null, { status: HTTP_BAD_REQUEST });
    }

    const { event } = purchase.data;
    const purchasedIds = new Set(event.products.map((product) => product.id));
    const productId = productIds.find((candidate) => purchasedIds.has(candidate));

    if (productId !== undefined) {
        await applyHublaPurchase(purchase.data, productId);
    }

    return new Response(null, { status: HTTP_OK });
}

export async function handleHublaWebhook(request: Request): Promise<Response> {
    const {
        HUBLA_WEBHOOK_TOKEN: expectedToken,
        HUBLA_PRODUCT_ID: productId,
        HUBLA_SUBSCRIPTION_PRODUCT_ID: subscriptionProductId,
    } = getEnvironment();
    const { headers } = request;

    if (expectedToken === undefined || productId === undefined) {
        logger.error("hubla webhook arrived without a configured token");
        return new Response(null, { status: HTTP_SERVICE_UNAVAILABLE });
    }

    const token = headers.get("x-hubla-token");

    if (
        token === null ||
        timingSafeEqual(tokenDigest(token), tokenDigest(expectedToken)) === false
    ) {
        logger.warn("hubla webhook refused: wrong token");
        return new Response(null, { status: HTTP_UNAUTHORIZED });
    }

    const delivery = hublaHeadersSchema.safeParse({
        deliveryMode: headers.get("x-hubla-delivery-mode"),
        sandbox: headers.get("x-hubla-sandbox"),
    });

    if (delivery.success === false) {
        logger.warn("hubla webhook refused: unexpected delivery headers");
        return new Response(null, { status: HTTP_BAD_REQUEST });
    }

    if (delivery.data.sandbox === "true") {
        return new Response(null, { status: HTTP_OK });
    }

    const productIds = [productId];

    if (subscriptionProductId !== undefined) {
        productIds.push(subscriptionProductId);
    }

    return await processPurchase(request, productIds);
}
