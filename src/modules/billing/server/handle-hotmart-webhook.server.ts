import { createHash, timingSafeEqual } from "node:crypto";
import {
    HOTMART_PURCHASE_APPROVED,
    HOTMART_PURCHASE_REFUNDED,
    hotmartEnvelopeSchema,
    hotmartPurchaseEventSchema,
} from "#/modules/billing/model/hotmart-event";
import { applyHotmartPurchase } from "#/modules/billing/server/hotmart-purchases.server";
import { getEnvironment } from "#/shared/server/env.server";
import {
    HTTP_BAD_REQUEST,
    HTTP_OK,
    HTTP_SERVICE_UNAVAILABLE,
    HTTP_UNAUTHORIZED,
} from "#/shared/server/http-response";

const TOKEN_HEADER = "x-hotmart-hottok";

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

export async function handleHotmartWebhook(request: Request): Promise<Response> {
    const { HOTMART_WEBHOOK_TOKEN: expectedToken, HOTMART_PRODUCT_ID: productId } =
        getEnvironment();

    if (expectedToken === undefined || productId === undefined) {
        return new Response(null, { status: HTTP_SERVICE_UNAVAILABLE });
    }

    const token = request.headers.get(TOKEN_HEADER);

    if (
        token === null ||
        timingSafeEqual(tokenDigest(token), tokenDigest(expectedToken)) === false
    ) {
        return new Response(null, { status: HTTP_UNAUTHORIZED });
    }

    const body = await parseJson(request);
    const envelope = hotmartEnvelopeSchema.safeParse(body);

    if (envelope.success === false) {
        return new Response(null, { status: HTTP_BAD_REQUEST });
    }

    if (
        envelope.data.event !== HOTMART_PURCHASE_APPROVED &&
        envelope.data.event !== HOTMART_PURCHASE_REFUNDED
    ) {
        return new Response(null, { status: HTTP_OK });
    }

    const purchase = hotmartPurchaseEventSchema.safeParse(body);

    if (purchase.success === false) {
        return new Response(null, { status: HTTP_BAD_REQUEST });
    }

    if (purchase.data.data.product.id === productId) {
        await applyHotmartPurchase(purchase.data);
    }

    return new Response(null, { status: HTTP_OK });
}
