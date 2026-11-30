CREATE TABLE "edit_format_assets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" text NOT NULL,
	"format" text NOT NULL,
	"kind" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"name" text NOT NULL,
	"storage_key" text NOT NULL,
	"preview_key" text,
	"transcript" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "edit_format_assets_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "edit_format_assets_format_known" CHECK ("edit_format_assets"."format" in ('split-screen', 'this-or-that', 'generic', 'hacking', 'ranking')),
	CONSTRAINT "edit_format_assets_kind_known" CHECK ("edit_format_assets"."kind" in ('image', 'video', 'audio')),
	CONSTRAINT "edit_format_assets_status_known" CHECK ("edit_format_assets"."status" in ('pending', 'ready', 'failed'))
);
--> statement-breakpoint
ALTER TABLE "edit_format_assets" ADD CONSTRAINT "edit_format_assets_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "edit_format_assets_user_format_idx" ON "edit_format_assets" USING btree ("user_id","format");