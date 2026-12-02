CREATE TABLE "editor_milestones" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" text NOT NULL,
	"milestone" text NOT NULL,
	"handoff_wait_ms" bigint,
	"queue_wait_ms" bigint,
	"render_duration_ms" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "editor_milestones_user_milestone_unique" UNIQUE("user_id","milestone"),
	CONSTRAINT "editor_milestones_known" CHECK ("editor_milestones"."milestone" in ('claude_connected', 'first_upload', 'first_ready', 'first_download'))
);
--> statement-breakpoint
-- Existing registrations cannot be measured for the full first day.
ALTER TABLE "user" ADD COLUMN "editor_tracking_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "editor_tracking_started_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "edit_sessions" ADD COLUMN "request_prepared_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "edit_sessions" ADD COLUMN "claude_received_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "edits" ADD COLUMN "render_attempt" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "edits" ADD COLUMN "render_queued_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "edits" ALTER COLUMN "render_queued_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "edits" ADD COLUMN "render_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "editor_milestones" ADD CONSTRAINT "editor_milestones_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "edits" ADD CONSTRAINT "edits_render_attempt_positive" CHECK ("edits"."render_attempt" >= 1);
