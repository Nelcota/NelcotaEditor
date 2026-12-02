import { z } from "zod";

export const HUBLA_PAYMENT_SUCCEEDED = "invoice.payment_succeeded";
export const HUBLA_INVOICE_REFUNDED = "invoice.refunded";

const identifierSchema = z.string().trim().min(1).max(255);
const invoiceSchema = z.object({
    id: identifierSchema,
    parentInvoiceId: identifierSchema.nullish(),
});
const productsSchema = z.array(z.object({ id: identifierSchema })).min(1);

export const hublaHeadersSchema = z.object({
    deliveryMode: z.literal("standard"),
    sandbox: z.enum(["true", "false"]),
});

export const hublaEnvelopeSchema = z.object({
    type: z.string().trim().min(1),
});

export const hublaPurchaseEventSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal(HUBLA_PAYMENT_SUCCEEDED),
        version: z.literal("2.0.0"),
        event: z.object({
            products: productsSchema,
            invoice: invoiceSchema.extend({
                status: z.literal("paid"),
                payer: z.object({ email: z.string().trim().pipe(z.email()) }),
            }),
        }),
    }),
    z.object({
        type: z.literal(HUBLA_INVOICE_REFUNDED),
        version: z.literal("2.0.0"),
        event: z.object({
            products: productsSchema,
            invoice: invoiceSchema.extend({ status: z.literal("refunded") }),
        }),
    }),
]);

export type HublaPurchaseEvent = z.infer<typeof hublaPurchaseEventSchema>;
