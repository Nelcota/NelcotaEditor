import { z } from "zod";
import { EDIT_FORMATS } from "#/modules/viral-formats/model/edit-status";

export const EDIT_ASSET_KINDS = ["image", "video", "audio"] as const;
export const EDIT_ASSET_STATUSES = ["pending", "ready", "failed"] as const;
export const MAX_EDIT_ASSET_AUDIO_SECONDS = 120;
export const MAX_EDIT_ASSETS = 12;
export const MAX_EDIT_ASSET_MEGABYTES = 20;
export const MAX_EDIT_ASSET_BYTES = MAX_EDIT_ASSET_MEGABYTES * 1024 * 1024;
export const EDIT_ASSET_ACCEPT = ".jpg,.jpeg,.png,.mp4,.mov,.m4a,.mp3,.wav,.ogg,.opus,.webm";

export const editAssetUploadSchema = z.object({
    format: z.enum(EDIT_FORMATS),
    file: z.file().min(1).max(MAX_EDIT_ASSET_BYTES),
});

const MAX_EDIT_ASSET_NAME_LENGTH = 255;
const editAssetFileNameSchema = z.string().trim().min(1).max(MAX_EDIT_ASSET_NAME_LENGTH);

/** What the browser declares before sending the file straight to storage. */
export const startEditAssetUploadSchema = z.object({
    format: z.enum(EDIT_FORMATS),
    fileName: editAssetFileNameSchema,
    sizeBytes: z.number().int().min(1).max(MAX_EDIT_ASSET_BYTES),
});

/** The same name as at the start: the stored file's extension comes from it. */
export const confirmEditAssetUploadSchema = z.object({
    format: z.enum(EDIT_FORMATS),
    assetId: z.uuid(),
    fileName: editAssetFileNameSchema,
});

export interface StartedEditAssetUpload {
    assetId: string;
    /** A signed storage link for the PUT, or null when the store takes no direct uploads. */
    uploadUrl: string | null;
    uploadHeaders: Record<string, string>;
}

export const editAssetIdSchema = z.object({ assetId: z.uuid() });

export type EditAssetUpload = z.infer<typeof editAssetUploadSchema>;
export type StartEditAssetUpload = z.infer<typeof startEditAssetUploadSchema>;
export type ConfirmEditAssetUpload = z.infer<typeof confirmEditAssetUploadSchema>;
export type EditAssetKind = (typeof EDIT_ASSET_KINDS)[number];
export type EditAssetStatus = (typeof EDIT_ASSET_STATUSES)[number];

export interface EditFormatAsset {
    id: string;
    name: string;
    kind: EditAssetKind;
    status: EditAssetStatus;
}

export type QueuedEditAsset = Pick<EditFormatAsset, "id" | "name" | "kind"> & {
    transcript: string | null;
};
