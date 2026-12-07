import { McpServer } from "@modelcontextprotocol/server";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { z } from "zod";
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

const SPLIT_SCREEN_GUIDE = [
    "Edits a raw talking-head video in the Tela dividida format: an example video in the top panel, the presenter in the bottom one, one-word captions on the seam.",
    "Before calling: read the transcript with get_video_transcript.",
    "Takes: keep only the last clean take of each sentence, drop restarts and false starts, and cut pauses longer than about 0.28 s; list the takes in the order they play.",
    "Panels: change the top panel at the start of a sentence. Use an example (another of the person's videos from list_my_videos, at a moment that matches what is being said) for most sentences.",
    "Use fullscreen for the turning-point sentence, a short joke or reaction, and the final call to action.",
    "Times in panels are seconds of the edited video (the takes played one after the other), starting at 0.",
    "Batches the person sent from Editor Oculto come from list_edit_queue: follow their adjustments in every video and pass the batch's sessionId.",
    "The render runs in the background; check it with get_edit.",
].join(" ");

const EDIT_QUEUE_GUIDE = [
    `Lists the batches the person queued in Editor Oculto by clicking "${EDIT_SESSION_REQUEST_LABEL}", oldest first.`,
    "Each batch has a format, the person's recent adjustments in chronological order and its raw videos. When adjustments conflict, use the most recent one.",
    "Audio guidance is provided as a transcript. For visual references call get_edit_asset_preview (a video returns its first frame). Use visualAssets in the edit plan to insert the image or silent video when the instructions call for it.",
    "Edit each video that is transcribed and has no edit yet: read its transcript with get_video_transcript, then call the format's edit tool with the batch's sessionId.",
    "Use create_split_screen_edit for split-screen (Tela dividida), create_contrast_edit for this-or-that (Contraste), create_gamified_edit for generic (Dinâmico gamificado), create_ranking_edit for ranking (Ranking), create_yap_edit for yap (Yap), create_dynamic_captions_edit for dynamic-captions (Legenda Dinâmica), and create_hacking_edit only for an older hacking (Hacking) batch.",
    "A video that is not transcribed yet is still being prepared; edit it on a later call.",
].join(" ");

const CONTRAST_GUIDE = [
    "Edits a raw talking-head video in the Contraste format: a vertical presenter, a topic header, and BOM and RUIM markers beside each evaluated option.",
    "Read get_video_transcript. Keep clean takes in playback order and cut restarts and long pauses.",
    "Write a short topic and label each option using the presenter's own words. Set good or bad based on what they say. Never invent a verdict.",
    "Use non-overlapping comparisons in edited time, after subtracting the cuts. Leave the intro and closing clear of comparison labels unless the speaker is evaluating an option there.",
    "When the person sent a batch, follow its adjustments and pass its sessionId from list_edit_queue.",
    "The render runs in the background; check it with get_edit.",
].join(" ");

const GAMIFIED_GUIDE = [
    "Edits a talking-head video in Dinâmico gamificado: quick cuts, short captions with coloured keywords, and a brief zoom, icon and cue sound on selected highlights.",
    "Read get_video_transcript first. Keep clean takes in playback order. Drop restarts and long pauses without cutting words, reactions or the final call to action.",
    "Choose individual spoken keywords for the captions. Add a few short highlights grounded in the transcript. Use step for instructions, tip for useful advice, and emphasis for a turning point or result. Avoid repeating a caption verbatim in a highlight.",
    "Highlights use edited seconds, after subtracting the cuts. Keep them in order, without overlap, and use the speaker's language for labels.",
    "When the person sent a batch, follow its adjustments and pass its sessionId from list_edit_queue. Check the background render with get_edit.",
].join(" ");

const YAP_GUIDE = [
    "Edits a direct-to-camera video as Yap: quick cuts, white captions with lime accents at the top, and animated callouts with a brief punch-in and cue sound.",
    "Read get_video_transcript first. Retain the last clean take of each sentence in playback order. Cut restarts and long pauses while keeping complete words, the opening hook, and the call to action.",
    "Pick individual spoken keywords for the captions. Add a few short callouts in the speaker's language. Use step for instructions, tip for advice and emphasis for a hook or result. Highlights use edited seconds and must not overlap.",
    "Use visualAssets for images or short silent videos from the batch when the person's instructions call for an insert. Asset times also use edited seconds.",
    "Follow batch adjustments and pass its sessionId from list_edit_queue. Check the background render with get_edit.",
].join(" ");

const DYNAMIC_CAPTIONS_GUIDE = [
    "Edits a talking-head video as Legenda Dinâmica: a centred horizontal strip in a portrait frame, jump cuts with changes in framing, and white, progressively revealed words with bold accents.",
    "Read get_video_transcript first. Keep the last clean take of each sentence, in source order without overlap. Use raw-video seconds for takes, remove retakes and dead air, and leave each word intact. The renderer handles framing and short audio tails across cuts.",
    "Select a few individual spoken keywords to set in bold at key moments. Let the timed transcript supply the actual captions. Keep the opening hook, story and final call to action. Use no visual inserts.",
    "Follow batch adjustments and pass its sessionId from list_edit_queue. Check the background render with get_edit.",
].join(" ");

const HACKING_GUIDE = [
    "Only for an older batch in the hacking format from list_edit_queue: pass its sessionId; Hacking no longer takes new edits. Edits a talking head as Hacking: yellow rank numbers across the top, a badge under each rank as it is revealed, a short item spotlight, white captions, and a yellow topic card below.",
    "Read get_video_transcript. Keep clean takes in playback order, trimming restarts and long pauses. Keep the list introduction, all ranked items and the closing.",
    "Use two to eight items that actually occur in the speech. Use the ranks the presenter gives, or number an unranked list in playback order. Do not invent items or rankings.",
    "Supply items in the order they are revealed, including countdowns such as 5, 4, 3, 2, 1. Set at when each item is first identified, in seconds after the cuts. Use a brief topic and labels in the speaker's language.",
    "Set outroAt at the start of a separate closing so the panel disappears while captions continue. For a queued batch, follow its adjustments and pass its sessionId. Check the background render with get_edit.",
].join(" ");

const RANKING_GUIDE = [
    "Edits a talking head as Ranking: a vertical list ordered by rank, with labels hidden until they are revealed and the current item highlighted in lime. Includes white captions.",
    "Read get_video_transcript. Keep clean takes in playback order, cutting restarts and long pauses while preserving the intro, all ranked items, and the closing.",
    "Use two to ten items from the video and keep the presenter's ranking. For a worst-to-best countdown, reveal the highest number first and number 1 last. Never invent items or rankings.",
    "Supply items in the order they are revealed, with at in seconds of the edited video when each label is first said. Use the speaker's language for the topic and short labels. Set outroAt to clear the list for a separate closing.",
    "Follow batch adjustments and pass its sessionId from list_edit_queue. Check the background render with get_edit.",
].join(" ");

const editIdInputSchema = z.object({
    editId: z.uuid().describe("The edit's id, from a create edit tool or list_my_edits."),
});

const transcriptInputSchema = z.object({
    videoId: z.uuid().describe("The id of one of the person's videos, from list_my_videos."),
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
                "Returns the word-by-word transcript of one of the person's videos, with start and end times in seconds.",
            inputSchema: transcriptInputSchema,
            annotations: { readOnlyHint: true },
        },
        async ({ videoId }) => {
            // Another person's video and a missing one answer the same.
            if ((await findOwnedVideoOrNull(videoId, userId)) === null) {
                return toErrorResult("Video not found.");
            }

            const words = await findTranscriptWords(videoId);

            if (words === null) {
                return toErrorResult(
                    "This video has no transcript yet. Try again once it is processed.",
                );
            }

            return toJsonResult(words);
        },
    );
}

async function queueEditResult(
    userId: string,
    request: FormatEditRequest,
): Promise<CallToolResult> {
    try {
        const { editId, status, isNewPlan } = await createFormatEdit(userId, request);

        if (isNewPlan === false) {
            return toJsonResult({
                editId,
                status,
                editsPage: EDITS_PAGE_URL,
                note: EDIT_ALREADY_IN_PROGRESS_NOTE,
            });
        }

        return toJsonResult({ editId, status, editsPage: EDITS_PAGE_URL });
    } catch (error) {
        if (error instanceof InvalidEditPlanError) {
            return toErrorResult(error.message);
        }

        // Written for the person (a full storage, for one); nothing was queued.
        if (error instanceof UserFacingError) {
            return toErrorResult(`Nothing was queued. Tell the person: ${error.message}`);
        }

        throw error;
    }
}

function registerEditTools(server: McpServer, userId: string): void {
    server.registerTool(
        "create_split_screen_edit",
        {
            title: "Editar em Tela dividida",
            description: SPLIT_SCREEN_GUIDE,
            inputSchema: splitScreenPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "split-screen", plan }),
    );

    server.registerTool(
        "create_contrast_edit",
        {
            title: "Editar em Contraste",
            description: CONTRAST_GUIDE,
            inputSchema: contrastPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "this-or-that", plan }),
    );

    server.registerTool(
        "create_gamified_edit",
        {
            title: "Editar em Dinâmico gamificado",
            description: GAMIFIED_GUIDE,
            inputSchema: gamifiedPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "generic", plan }),
    );

    server.registerTool(
        "create_hacking_edit",
        {
            title: "Editar em Hacking",
            description: HACKING_GUIDE,
            inputSchema: hackingPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "hacking", plan }),
    );

    server.registerTool(
        "create_ranking_edit",
        {
            title: "Editar em Ranking",
            description: RANKING_GUIDE,
            inputSchema: rankingPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "ranking", plan }),
    );

    server.registerTool(
        "create_yap_edit",
        {
            title: "Editar em Yap",
            description: YAP_GUIDE,
            inputSchema: gamifiedPlanSchema,
        },
        async (plan) => await queueEditResult(userId, { format: "yap", plan }),
    );

    server.registerTool(
        "create_dynamic_captions_edit",
        {
            title: "Editar em Legenda Dinâmica",
            description: DYNAMIC_CAPTIONS_GUIDE,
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
            annotations: { readOnlyHint: true },
        },
        async () => {
            const batches = await listQueuedEditSessions(userId);
            await markClaudeReceived(
                userId,
                batches.map((batch) => batch.sessionId),
            );
            return toJsonResult(batches);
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

    const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });
    registerFormatTools(server);
    registerVideoTools(server, userId);
    registerEditTools(server, userId);
    registerEditContextTools(server, userId);
    return server;
}
