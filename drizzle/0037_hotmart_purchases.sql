CREATE TABLE "hotmart_purchases" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"product_id" bigint NOT NULL,
	"transaction_code" text NOT NULL,
	"buyer_email_hash" text,
	"refunded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hotmart_purchases_product_transaction_unique" UNIQUE("product_id","transaction_code"),
	CONSTRAINT "hotmart_purchases_product_positive" CHECK ("hotmart_purchases"."product_id" > 0),
	CONSTRAINT "hotmart_purchases_owner_or_refund" CHECK (("hotmart_purchases"."buyer_email_hash" is null) = ("hotmart_purchases"."refunded_at" is not null))
);
--> statement-breakpoint
CREATE INDEX "hotmart_purchases_active_buyer_idx" ON "hotmart_purchases" USING btree ("product_id","buyer_email_hash") WHERE "hotmart_purchases"."refunded_at" is null;