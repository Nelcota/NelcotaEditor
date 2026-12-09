import type { CallToolResult, McpServer } from "@modelcontextprotocol/server";
import { editAssetIdSchema } from "#/modules/viral-formats/model/edit-format-asset";
import { sessionNoteInputSchema } from "#/modules/viral-formats/model/edit-session";
import { findFormatAsset } from "#/modules/viral-formats/server/edit-format-assets.server";
import {
    EditSessionNotesFullError,
    saveFormatPreference,
} from "#/modules/viral-formats/server/edit-session-commands.server";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";

const READ_PREVIEW_TIMEOUT_MS = 10_000;
// The worker writes a 640 px JPEG, tens of kilobytes; anything near this is not that preview.
const MAX_PREVIEW_BYTES = 2 * 1024 * 1024;

class PreviewTooLargeError extends Error {
    constructor(key: string) {
        super(`The edit asset preview ${key} is larger than ${MAX_PREVIEW_BYTES} bytes`);
        this.name = "PreviewTooLargeError";
    }
}

function textResult(text: string, isError: boolean): CallToolResult {
    return { content: [{ type: "text", text }], isError };
}

/** Read straight into memory: the web server has no scratch folder that a sweep cleans. */
async function readPreview(key: string): Promise<string> {
    const bytes = await getFileStorage().readFileStart(key, {
        byteCount: MAX_PREVIEW_BYTES + 1,
        signal: AbortSignal.timeout(READ_PREVIEW_TIMEOUT_MS),
    });

    if (bytes.length > MAX_PREVIEW_BYTES) {
        throw new PreviewTooLargeError(key);
    }

    return Buffer.from(bytes).toString("base64");
}

function registerPreviewTool(server: McpServer, userId: string): void {
    server.registerTool(
        "get_edit_asset_preview",
        {
            title: "Ver referência da edição",
            description:
                "Shows an uploaded image or the first frame of a video from list_edit_queue. The preview is only context; use the asset id in visualAssets to insert it in the final edit.",
            inputSchema: editAssetIdSchema,
            annotations: { readOnlyHint: true },
        },
        async ({ assetId }): Promise<CallToolResult> => {
            const asset = await findFormatAsset(userId, assetId);

            if (asset === null || asset.status !== "ready" || asset.previewKey === null) {
                return textResult("No visual preview is available for this asset.", true);
            }

            return {
                content: [
                    { type: "text", text: asset.name },
                    {
                        type: "image",
                        mimeType: "image/jpeg",
                        data: await readPreview(asset.previewKey),
                    },
                ],
            };
        },
    );
}

function registerPreferenceTool(server: McpServer, userId: string): void {
    server.registerTool(
        "save_edit_format_preference",
        {
            title: "Salvar preferência de edição",
            description:
                "Saves a short preference for future batches of the format identified by this sessionId from list_edit_queue. Call only when the user explicitly asks to remember a preference for future edits of that format.",
            inputSchema: sessionNoteInputSchema,
            annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        },
        async (input): Promise<CallToolResult> => {
            try {
                const saved = await saveFormatPreference(userId, input);

                if (saved === false) {
                    return textResult("That session was not found.", true);
                }

                return textResult("Preference saved for future batches of this format.", false);
            } catch (error) {
                if (error instanceof EditSessionNotesFullError) {
                    return textResult("This batch has no room for more adjustments.", true);
                }

                throw error;
            }
        },
    );
}

export function registerEditContextTools(server: McpServer, userId: string): void {
    registerPreviewTool(server, userId);
    registerPreferenceTool(server, userId);
}
