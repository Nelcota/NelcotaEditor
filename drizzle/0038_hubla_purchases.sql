CREATE TABLE "hubla_purchases" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"product_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"buyer_email_hash" text,
	"refunded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hubla_purchases_product_invoice_unique" UNIQUE("product_id","invoice_id"),
	CONSTRAINT "hubla_purchases_owner_or_refund" CHECK (("hubla_purchases"."buyer_email_hash" is null) = ("hubla_purchases"."refunded_at" is not null))
);
--> statement-breakpoint
CREATE INDEX "hubla_purchases_active_buyer_idx" ON "hubla_purchases" USING btree ("product_id","buyer_email_hash") WHERE "hubla_purchases"."refunded_at" is null;