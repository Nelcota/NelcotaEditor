import {
    MAX_EDIT_ASSET_BYTES,
    MAX_EDIT_ASSET_MEGABYTES,
} from "#/modules/viral-formats/model/edit-format-asset";
import type { EditFormat } from "#/modules/viral-formats/model/edit-status";
import {
    confirmMyEditAssetUpload,
    startMyEditAssetUpload,
    uploadMyEditAsset,
} from "#/modules/viral-formats/server/edit-format-asset-functions";

// 20 MB on a slow mobile connection (about 0.5 Mbit/s) takes a little over 5 minutes.
const STORAGE_UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;
const STORAGE_UPLOAD_FAILED_MESSAGE = "Não foi possível enviar o arquivo. Tente de novo.";

export class EditAssetUploadError extends Error {
    constructor(message: string, options?: ErrorOptions) {
        super(message, options);
        this.name = "EditAssetUploadError";
    }
}

interface StorageUpload {
    uploadUrl: string;
    uploadHeaders: Record<string, string>;
    file: File;
}

/** Storage answers in XML, so only the status matters; the person sees one plain message. */
async function putIntoStorage(upload: StorageUpload): Promise<void> {
    const { uploadUrl, uploadHeaders, file } = upload;

    try {
        const response = await fetch(uploadUrl, {
            method: "PUT",
            headers: uploadHeaders,
            body: file,
            signal: AbortSignal.timeout(STORAGE_UPLOAD_TIMEOUT_MS),
        });

        if (response.ok === false) {
            throw new EditAssetUploadError(STORAGE_UPLOAD_FAILED_MESSAGE);
        }
    } catch (error) {
        if (error instanceof EditAssetUploadError) {
            throw error;
        }

        throw new EditAssetUploadError(STORAGE_UPLOAD_FAILED_MESSAGE, { cause: error });
    }
}

async function sendThroughApp(file: File, format: EditFormat): Promise<void> {
    const form = new FormData();
    form.set("format", format);
    form.set("file", file);
    await uploadMyEditAsset({ data: form });
}

/**
 * Sends the file straight to storage when the server hands out a link, so 20 MB never pass
 * through the web server, and through the app when it does not (files on the server's disk).
 */
export async function uploadEditAssetFile(file: File, format: EditFormat): Promise<void> {
    if (file.size === 0 || file.size > MAX_EDIT_ASSET_BYTES) {
        throw new EditAssetUploadError(`Escolha um arquivo de até ${MAX_EDIT_ASSET_MEGABYTES} MB.`);
    }

    const fileName = file.name;
    const started = await startMyEditAssetUpload({
        data: { format, fileName, sizeBytes: file.size },
    });
    const uploadUrl = started.uploadUrl;

    if (uploadUrl === null) {
        await sendThroughApp(file, format);
        return;
    }

    await putIntoStorage({ uploadUrl, uploadHeaders: started.uploadHeaders, file });
    await confirmMyEditAssetUpload({ data: { format, assetId: started.assetId, fileName } });
}
