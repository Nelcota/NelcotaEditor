-- Plain CREATE INDEX, not CONCURRENTLY: the Drizzle migrator runs every pending migration inside
-- one transaction, where CONCURRENTLY is refused. The tables are small enough for the short lock.
CREATE INDEX "session_impersonated_by_idx" ON "session" USING btree ("impersonated_by");--> statement-breakpoint
CREATE INDEX "user_created_at_idx" ON "user" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "videos_user_id_created_at_id_idx" ON "videos" USING btree ("user_id","created_at" DESC NULLS FIRST,"id" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "videos_created_at_idx" ON "videos" USING btree ("created_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "videos_status_created_at_idx" ON "videos" USING btree ("status","created_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "videos_unmeasured_files_idx" ON "videos" USING btree ("id") WHERE "videos"."source_bytes" is null and ("videos"."source_path" is not null or "videos"."thumbnail_path" is not null);--> statement-breakpoint
CREATE INDEX "clips_unmeasured_files_idx" ON "clips" USING btree ("id") WHERE "clips"."output_bytes" is null and ("clips"."output_path" is not null or "clips"."poster_path" is not null);--> statement-breakpoint
CREATE INDEX "support_tickets_last_message_at_id_idx" ON "support_tickets" USING btree ("last_message_at","id");--> statement-breakpoint
CREATE INDEX "edits_session_video_created_at_idx" ON "edits" USING btree ("session_id","video_id","created_at" DESC NULLS FIRST,"id" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "edits_unfinished_updated_at_idx" ON "edits" USING btree ("updated_at","id") WHERE "edits"."status" in ('queued', 'rendering');--> statement-breakpoint
DROP INDEX "videos_user_id_created_at_idx";--> statement-breakpoint
DROP INDEX "edits_session_id_idx";
