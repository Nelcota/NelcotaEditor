import * as Effect from "effect/Effect";
import { McpServer } from "@modelcontextprotocol/server";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
    EDIT_SKILLS,
    EDITOR_INSTRUCTIONS,
    editQueueInputSchema,
    resolveBatch,
} from "#/modules/mcp/server/edit-skills.server";
import {
    findTakeTimingIssue,
    measureCutSeconds,
    presenterPlanSchema,
    MAX_CUT_SECONDS,
} from "#/modules/viral-formats/model/presenter-plan";
import { toPresenterWords } from "#/modules/viral-formats/model/presenter-timeline";
import { registerEditContextTools } from "#/modules/mcp/server/register-edit-context-tools.server";
import { findOwnedVideoOrNull } from "#/modules/video-records/server/find-owned-video.server";
import { findTranscriptWords } from "#/modules/transcription/server/find-transcript-words.server";
import { ALL_FILTER } from "#/modules/videos/model/video-list-filter";
import { DEFAULT_VIDEO_SORT } from "#/modules/videos/model/video-sort";
import { listUserVideosPage } from "#/modules/videos/server/video-queries.server";
import { MCP_RESOURCE } from "#/modules/auth/server/auth.server";
import { contrastPlanSchema } from "#/modules/viral-formats/model/contrast-plan";
import { dynamicCaptionsPlanSchema } from "#/modules/viral-formats/model/dynamic-captions-plan";
import { InvalidEditPlanError } from "#/modules/viral-formats/model/edit-errors";
import { isEditFormat } from "#/modules/viral-formats/model/edit-status";
import { gamifiedPlanSchema } from "#/modules/viral-formats/model/gamified-plan";
import { hackingPlanSchema } from "#/modules/viral-formats/model/hacking-plan";
import { rankingPlanSchema } from "#/modules/viral-formats/model/ranking-plan";
import { splitScreenPlanSchema } from "#/modules/viral-formats/model/split-screen-plan";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import { createFormatEdit } from "#/modules/viral-formats/server/create-format-edit.server";
import type { FormatEditRequest } from "#/modules/viral-formats/server/create-format-edit.server";
import { findUserEdit, listUserEdits } from "#/modules/viral-formats/server/edit-queries.server";
import { EDIT_SESSION_REQUEST_LABEL } from "#/modules/viral-formats/model/edit-session";
import { UserFacingError } from "#/shared/server/user-facing-error";
import {
    listQueuedEditSessions,
    markClaudeReceived,
} from "#/modules/viral-formats/server/edit-session-queries.server";

const SERVER_NAME = "editor-oculto";
const SERVER_VERSION = "1.0.0";
/** Enough for Claude to pick a recent video; older ones are found by title in the app. */
const MAX_LISTED_VIDEOS = 25;
const DEFAULT_LISTED_VIDEOS = 10;

const listVideosInputSchema = z.object({
    limit: z
        .number()
        .int()
        .min(1)
        .max(MAX_LISTED_VIDEOS)
        .default(DEFAULT_LISTED_VIDEOS)
        .describe("How many of the most recent videos to return."),
});

/** Where the person sees and downloads their edits. */
const EDITS_PAGE_URL = new URL("/edits", MCP_RESOURCE).toString();
const EDIT_ALREADY_IN_PROGRESS_NOTE =
    "An edit of this video from this batch is already queued or rendering, so this plan was not used. Tell the person, and send the plan again once that edit is done if it is still needed.";

const EDIT_QUEUE_GUIDE = [
    `Loads the skill, adjustments, references and videos prepared with "${EDIT_SESSION_REQUEST_LABEL}".`,
    "Use batch for a specific request, e.g. Contraste #2. Without it returns the oldest pending batches.",
    EDITOR_INSTRUCTIONS,
].join(" ");

const editIdInputSchema = z.object({
    editId: z.uuid().describe("The edit's id, from a create edit tool or list_my_edits."),
});

const transcriptInputSchema = z.object({
    videoId: z.uuid().describe("Video from list_edit_queue or list_my_videos."),
    takes: presenterPlanSchema.shape.takes
        .optional()
        .describe(
            "Supply selected raw takes to see the words on the edited clock before submitting a plan.",
        ),
});

function toJsonResult(value: unknown): CallToolResult {
    return { content: [{ type: "text", text: JSON.stringify(value) }] };
}

function toErrorResult(message: string): CallToolResult {
    return { content: [{ type: "text", text: message }], isError: true };
}

function registerFormatTools(server: McpServer): void {
    server.registerTool(
        "list_viral_formats",
        {
            title: "Formatos Virais",
            description:
                "Lists the Editor Oculto viral formats and whether each one is available for editing.",
            annotations: { readOnlyHint: true },
        },
        () =>
            toJsonResult(
                VIRAL_FORMATS.map((format) => ({ ...format, isEditable: isEditFormat(format.id) })),
            ),
    );
}

function registerVideoTools(server: McpServer, userId: string): void {
    server.registerTool(
        "list_my_videos",
        {
            title: "Meus vídeos",
            description:
                "Lists the signed-in person's most recent videos on Editor Oculto, newest first.",
            inputSchema: listVideosInputSchema,
            annotations: { readOnlyHint: true },
        },
        async ({ limit }) => {
            const page = await listUserVideosPage(userId, {
                query: "",
                filter: ALL_FILTER,
                sort: DEFAULT_VIDEO_SORT,
                cursor: null,
                limit,
            });

            return toJsonResult(
                page.items.map((video) => ({
                    id: video.id,
                    title: video.title,
                    status: video.status,
                    durationSeconds: video.durationSeconds,
                    readyClipCount: video.readyClipCount,
                    createdAt: video.createdAt,
                })),
            );
        },
    );

    server.registerTool(
        "get_video_transcript",
        {
            title: "Transcrição do vídeo",
            description:
                "Returns raw word timings in seconds. Pass takes to preview the kept words and exact edited timings for the skill.",
            inputSchema: transcriptInputSchema,
            annotations: { readOnlyHint: true },
        },
        async ({ videoId, takes }) => {
            // Another person's video and a missing one answer the same.
            const video = await findOwnedVideoOrNull(videoId, userId);
            if (video === null) {
                return toErrorResult("Video not found.");
            }

            const words = await findTranscriptWords(videoId);

            if (words === null) {
                return toErrorResult(
                    "This video has no transcript yet. Try again once it is processed.",
                );
            }

            if (takes === undefined) {
                return toJsonResult(words);
            }

            const timingIssue = findTakeTimingIssue(takes, video.durationSeconds);
            if (timingIssue !== null) {
                return toErrorResult(timingIssue);
            }

            const duration = measureCutSeconds(takes);
            if (duration > MAX_CUT_SECONDS) {
                return toErrorResult(`Keep at most ${MAX_CUT_SECONDS} seconds of speech.`);
            }

            return toJsonResult({ duration, words: toPresenterWords(takes, words) });
        },
    );
}

type EditFailure =
    | { _tag: "InvalidPlan"; message: string }
    | { _tag: "Unavailable"; message: string }
    | { _tag: "Unexpected"; cause: unknown };

// Only plan feedback and messages explicitly written for the buyer may reach Claude.
function classifyEditFailure(error: unknown): EditFailure {
    if (error instanceof InvalidEditPlanError) {
        return { _tag: "InvalidPlan", message: error.message };
    }

    if (error instanceof UserFacingError) {
        return { _tag: "Unavailable", message: error.message };
    }

    return { _tag: "Unexpected", cause: error };
}

function queueEditResult(userId: string, request: FormatEditRequest): Promise<CallToolResult> {
    const queued = Effect.tryPromise({
        try: () => createFormatEdit(userId, request),
        catch: classifyEditFailure,
    });

    return Effect.runPromise(
        queued.pipe(
            Effect.map(({ editId, status, isNewPlan }) => {
                const result = { editId, status, editsPage: EDITS_PAGE_URL };

                if (isNewPlan === false) {
                    return toJsonResult({ ...result, note: EDIT_ALREADY_IN_PROGRESS_NOTE });
                }

                return toJsonResult(result);
            }),
            Effect.catchTags({
                InvalidPlan: ({ message }) => Effect.succeed(toErrorResult(message)),
                Unavailable: ({ message }) =>
                    Effect.succeed(
                        toErrorResult(`Nothing was queued. Tell the person: ${message}`),
                    ),
                Unexpected: ({ cause }) => Effect.fail(cause),
            }),
        ),
    );
}

function registerEditTools(server: McpServer, userId: string): void {
    server.registerTool(
        EDIT_SKILLS["split-screen"].tool,
        {
            title: "Editar em Tela dividida",
            description: EDIT_SKILLS["split-screen"].instructions,
            inputSchema: splitScreenPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "split-screen", plan }),
    );

    server.registerTool(
        EDIT_SKILLS["this-or-that"].tool,
        {
            title: "Editar em Contraste",
            description: EDIT_SKILLS["this-or-that"].instructions,
            inputSchema: contrastPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "this-or-that", plan }),
    );

    server.registerTool(
        EDIT_SKILLS["generic"].tool,
        {
            title: "Editar em Dinâmico gamificado",
            description: EDIT_SKILLS["generic"].instructions,
            inputSchema: gamifiedPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "generic", plan }),
    );

    server.registerTool(
        EDIT_SKILLS["hacking"].tool,
        {
            title: "Editar em Hacking",
            description: EDIT_SKILLS["hacking"].instructions,
            inputSchema: hackingPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "hacking", plan }),
    );

    server.registerTool(
        EDIT_SKILLS["ranking"].tool,
        {
            title: "Editar em Ranking",
            description: EDIT_SKILLS["ranking"].instructions,
            inputSchema: rankingPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "ranking", plan }),
    );

    server.registerTool(
        EDIT_SKILLS["yap"].tool,
        {
            title: "Editar em Yap",
            description: EDIT_SKILLS["yap"].instructions,
            inputSchema: gamifiedPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "yap", plan }),
    );

    server.registerTool(
        EDIT_SKILLS["dynamic-captions"].tool,
        {
            title: "Editar em Legenda Dinâmica",
            description: EDIT_SKILLS["dynamic-captions"].instructions,
            inputSchema: dynamicCaptionsPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "dynamic-captions", plan }),
    );

    server.registerTool(
        "get_edit",
        {
            title: "Andamento da edição",
            description:
                "Returns one edit's status (queued, rendering, done or failed). A done edit is watched and downloaded on the edits page.",
            inputSchema: editIdInputSchema,
            annotations: { readOnlyHint: true },
        },
        async ({ editId }) => {
            const edit = await findUserEdit(userId, editId);

            if (edit === null) {
                return toErrorResult("Edit not found.");
            }

            return toJsonResult({ ...edit, editsPage: EDITS_PAGE_URL });
        },
    );

    server.registerTool(
        "list_my_edits",
        {
            title: "Minhas edições",
            description: "Lists the person's latest edits, newest first, with their status.",
            annotations: { readOnlyHint: true },
        },
        async () => toJsonResult(await listUserEdits(userId)),
    );

    server.registerTool(
        "list_edit_queue",
        {
            title: "Fila de edições",
            description: EDIT_QUEUE_GUIDE,
            inputSchema: editQueueInputSchema,
            annotations: { readOnlyHint: true },
        },
        async ({ batch }) => {
            if (batch === undefined) {
                const queue = await listQueuedEditSessions(userId);
                return toJsonResult(
                    queue.map((entry) => ({ ...entry, skill: EDIT_SKILLS[entry.format] })),
                );
            }

            const selection = resolveBatch(batch);
            if (selection === null) {
                return toErrorResult(
                    "Use the exact format name and batch number from Editor Oculto.",
                );
            }

            const batches = await listQueuedEditSessions(userId, selection);
            await markClaudeReceived(
                userId,
                batches.map((entry) => entry.sessionId),
            );
            return toJsonResult(
                batches.map((entry) => ({ ...entry, skill: EDIT_SKILLS[entry.format] })),
            );
        },
    );
}

/**
 * The MCP server a person's Claude talks to, built per request for the person the access token
 * names. Every tool reads only that person's data.
 */
export function buildMcpServer(userId: string): McpServer {
    if (userId.trim().length === 0) {
        throw new Error("An MCP server needs the signed-in person's id");
    }

    const server = new McpServer(
        { name: SERVER_NAME, version: SERVER_VERSION },
        { instructions: EDITOR_INSTRUCTIONS },
    );
    registerFormatTools(server);
    registerVideoTools(server, userId);
    registerEditTools(server, userId);
    registerEditContextTools(server, userId);
    return server;
}
