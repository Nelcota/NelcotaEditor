import { sql } from "drizzle-orm";
import {
    bigint,
    check,
    index,
    integer,
    jsonb,
    pgTable,
    text,
    timestamp,
    unique,
    uuid,
} from "drizzle-orm/pg-core";
import { user } from "#/modules/auth/auth.schema";
import { videos } from "#/modules/video-records/video-records.schema";
import {
    EDIT_SESSION_STATUSES,
    MAX_SESSION_NOTE_LENGTH,
} from "#/modules/viral-formats/model/edit-session";
import {
    EDIT_ASSET_KINDS,
    EDIT_ASSET_STATUSES,
} from "#/modules/viral-formats/model/edit-format-asset";
import { EDIT_FORMATS, EDIT_STATUSES } from "#/modules/viral-formats/model/edit-status";
import type { ContrastPlan } from "#/modules/viral-formats/model/contrast-plan";
import type { DynamicCaptionsPlan } from "#/modules/viral-formats/model/dynamic-captions-plan";
import type { GamifiedPlan } from "#/modules/viral-formats/model/gamified-plan";
import type { HackingPlan } from "#/modules/viral-formats/model/hacking-plan";
import { MAX_EDIT_TITLE_LENGTH } from "#/modules/viral-formats/model/presenter-plan";
import type { RankingPlan } from "#/modules/viral-formats/model/ranking-plan";
import type { SplitScreenPlan } from "#/modules/viral-formats/model/split-screen-plan";

/** Constant values written into the CHECKs; never user input. */
const EDIT_STATUS_LIST = EDIT_STATUSES.map((status) => `'${status}'`).join(", ");
const EDIT_FORMAT_LIST = EDIT_FORMATS.map((format) => `'${format}'`).join(", ");
const SESSION_STATUS_LIST = EDIT_SESSION_STATUSES.map((status) => `'${status}'`).join(", ");

/**
 * A batch the person prepares for one format: the raw videos and the adjustments for all of them.
 * The number counts the person's edits in that format ("Tela dividida #2").
 */
export const editSessions = pgTable(
    "edit_sessions",
    {
        id: uuid("id")
            .primaryKey()
            .default(sql`uuidv7()`),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        format: text("format", { enum: EDIT_FORMATS }).notNull(),
        number: integer("number").notNull(),
        status: text("status", { enum: EDIT_SESSION_STATUSES }).notNull().default("collecting"),
        requestPreparedAt: timestamp("request_prepared_at", { withTimezone: true }),
        claudeReceivedAt: timestamp("claude_received_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        check(
            "edit_sessions_status_known",
            sql`${table.status} in (${sql.raw(SESSION_STATUS_LIST)})`,
        ),
        check("edit_sessions_format_known", sql`${table.format} in (${sql.raw(EDIT_FORMAT_LIST)})`),
        check("edit_sessions_number_positive", sql`${table.number} >= 1`),
        unique("edit_sessions_user_format_number_unique").on(
            table.userId,
            table.format,
            table.number,
        ),
        index("edit_sessions_user_id_created_at_idx").on(table.userId, table.createdAt.desc()),
    ],
);

/** The raw videos in a batch; a video belongs to one batch at most. */
export const editSessionVideos = pgTable(
    "edit_session_videos",
    {
        id: uuid("id")
            .primaryKey()
            .default(sql`uuidv7()`),
        sessionId: uuid("session_id")
            .notNull()
            .references(() => editSessions.id, { onDelete: "cascade" }),
        videoId: uuid("video_id")
            .notNull()
            .unique()
            .references(() => videos.id, { onDelete: "cascade" }),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [index("edit_session_videos_session_id_idx").on(table.sessionId)],
);

/** What the person asks for every video of the batch, in their own words, oldest first. */
export const editSessionNotes = pgTable(
    "edit_session_notes",
    {
        id: uuid("id")
            .primaryKey()
            .default(sql`uuidv7()`),
        sessionId: uuid("session_id")
            .notNull()
            .references(() => editSessions.id, { onDelete: "cascade" }),
        body: text("body").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        check(
            "edit_session_notes_body_length",
            sql`char_length(${table.body}) between 1 and ${sql.raw(String(MAX_SESSION_NOTE_LENGTH))}`,
        ),
        index("edit_session_notes_session_id_idx").on(table.sessionId),
    ],
);

/**
 * One raw video edited into a viral format by the person's Claude. The plan is the format's own
 * instructions, validated against its Zod schema before it is stored, so its shape is known.
 */
export const edits = pgTable(
    "edits",
    {
        id: uuid("id")
            .primaryKey()
            .default(sql`uuidv7()`),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        // The raw talking head; its folder in storage also holds the edit's file.
        videoId: uuid("video_id")
            .notNull()
            .references(() => videos.id, { onDelete: "cascade" }),
        // The batch it came from; edits made straight from Claude belong to none.
        sessionId: uuid("session_id").references(() => editSessions.id, { onDelete: "set null" }),
        title: text("title").notNull(),
        format: text("format", { enum: EDIT_FORMATS }).notNull(),
        status: text("status", { enum: EDIT_STATUSES }).notNull().default("queued"),
        plan: jsonb("plan")
            .$type<
                | SplitScreenPlan
                | ContrastPlan
                | GamifiedPlan
                | HackingPlan
                | RankingPlan
                | DynamicCaptionsPlan
            >()
            .notNull(),
        outputPath: text("output_path"),
        outputBytes: bigint("output_bytes", { mode: "number" }),
        errorMessage: text("error_message"),
        renderAttempt: integer("render_attempt").default(1).notNull(),
        // Bumped only when the recovery starts an interrupted render again; a retry by the owner
        // resets it, so their retries never use up the automatic resumes.
        automaticResumeCount: integer("automatic_resume_count").default(0).notNull(),
        renderQueuedAt: timestamp("render_queued_at", { withTimezone: true }).defaultNow(),
        renderStartedAt: timestamp("render_started_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        check("edits_status_known", sql`${table.status} in (${sql.raw(EDIT_STATUS_LIST)})`),
        check("edits_render_attempt_positive", sql`${table.renderAttempt} >= 1`),
        check("edits_automatic_resume_count_not_negative", sql`${table.automaticResumeCount} >= 0`),
        check("edits_format_known", sql`${table.format} in (${sql.raw(EDIT_FORMAT_LIST)})`),
        check(
            "edits_title_length",
            sql`char_length(${table.title}) between 1 and ${sql.raw(String(MAX_EDIT_TITLE_LENGTH))}`,
        ),
        check(
            "edits_done_has_output",
            sql`${table.status} <> 'done' or ${table.outputPath} is not null`,
        ),
        index("edits_user_id_created_at_idx").on(table.userId, table.createdAt.desc()),
        index("edits_video_id_idx").on(table.videoId),
        // The latest edit of each video of a batch; its leading column also covers the foreign key.
        index("edits_session_video_created_at_idx").on(
            table.sessionId,
            table.videoId,
            table.createdAt.desc().nullsFirst(),
            table.id.desc().nullsFirst(),
        ),
        // The recovery sweep looks only at renders still waiting or running.
        index("edits_unfinished_updated_at_idx")
            .on(table.updatedAt, table.id)
            .where(sql`${table.status} in ('queued', 'rendering')`),
    ],
);

export type Edit = typeof edits.$inferSelect;

export const editFormatAssets = pgTable(
    "edit_format_assets",
    {
        id: uuid("id")
            .primaryKey()
            .default(sql`uuidv7()`),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        format: text("format", { enum: EDIT_FORMATS }).notNull(),
        kind: text("kind", { enum: EDIT_ASSET_KINDS }).notNull(),
        status: text("status", { enum: EDIT_ASSET_STATUSES }).notNull().default("pending"),
        name: text("name").notNull(),
        storageKey: text("storage_key").notNull().unique(),
        previewKey: text("preview_key"),
        transcript: text("transcript"),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        index("edit_format_assets_user_format_idx").on(table.userId, table.format),
        check(
            "edit_format_assets_format_known",
            sql`${table.format} in (${sql.raw(EDIT_FORMAT_LIST)})`,
        ),
        check("edit_format_assets_kind_known", sql`${table.kind} in ('image', 'video', 'audio')`),
        check(
            "edit_format_assets_status_known",
            sql`${table.status} in ('pending', 'ready', 'failed')`,
        ),
    ],
);

export type StoredEditFormatAsset = typeof editFormatAssets.$inferSelect;
