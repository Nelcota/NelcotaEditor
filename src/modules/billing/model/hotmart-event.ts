import { z } from "zod";

export const HOTMART_PURCHASE_APPROVED = "PURCHASE_APPROVED";
export const HOTMART_PURCHASE_REFUNDED = "PURCHASE_REFUNDED";

const purchaseSchema = z.object({
    product: z.object({ id: z.number().int().positive() }),
    purchase: z.object({ transaction: z.string().trim().min(1).max(128) }),
});

export const hotmartEnvelopeSchema = z.object({
    event: z.string().trim().min(1).max(128),
});

export const hotmartPurchaseEventSchema = z.discriminatedUnion("event", [
    z.object({
        event: z.literal(HOTMART_PURCHASE_APPROVED),
        data: purchaseSchema.extend({
            buyer: z.object({ email: z.string().trim().toLowerCase().pipe(z.email().max(254)) }),
        }),
    }),
    z.object({
        event: z.literal(HOTMART_PURCHASE_REFUNDED),
        data: purchaseSchema,
    }),
]);

export type HotmartPurchaseEvent = z.infer<typeof hotmartPurchaseEventSchema>;
