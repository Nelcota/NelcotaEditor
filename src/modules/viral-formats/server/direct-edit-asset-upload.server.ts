import { randomUUID } from "node:crypto";
import {
    MAX_EDIT_ASSET_BYTES,
    MAX_EDIT_ASSET_MEGABYTES,
} from "#/modules/viral-formats/model/edit-format-asset";
import type {
    ConfirmEditAssetUpload,
    StartEditAssetUpload,
    StartedEditAssetUpload,
} from "#/modules/viral-formats/model/edit-format-asset";
import { ensureEditAssetQueue } from "#/modules/viral-formats/server/edit-asset-queue.server";
import {
    scheduleEditAssetUploadSweep,
    toEditAssetFolder,
} from "#/modules/viral-formats/server/edit-asset-upload-sweep.server";
import {
    assertAssetCapacity,
    findFormatAsset,
    saveFormatAsset,
} from "#/modules/viral-formats/server/edit-format-assets.server";
import {
    EDIT_ASSET_HEADER_BYTES,
    identifyEditAssetHeader,
    readEditAssetExtension,
} from "#/modules/viral-formats/server/identify-edit-asset.server";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { logger } from "#/shared/server/logger.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

// The browser starts the PUT right after it gets the link; a slow one already under way goes on.
const UPLOAD_LINK_LIFETIME_SECONDS = 10 * 60;
const HEADER_READ_TIMEOUT_MS = 15_000;
const MISSING_FILE_MESSAGE = "O arquivo não chegou. Tente enviar de novo.";

interface EditAssetLocation {
    userId: string;
    assetId: string;
    fileName: string;
}

/** Rebuilt from the session's user each time, so a client never names where a file goes. */
function toEditAssetKey(location: EditAssetLocation): string {
    const extension = readEditAssetExtension(location.fileName);
    const assetId = location.assetId;

    return `${toEditAssetFolder({ userId: location.userId, assetId })}/${assetId}.${extension}`;
}

/**
 * Checks capacity and the file's extension, then hands out a link to PUT the file straight into
 * storage, so the bytes skip the web server. Without such a link (files on this disk) the
 * browser sends the file through the app as before.
 */
export async function startEditAssetUpload(
    userId: string,
    input: StartEditAssetUpload,
): Promise<StartedEditAssetUpload> {
    await assertAssetCapacity(userId, input.format);
    const assetId = randomUUID();
    const key = toEditAssetKey({ userId, assetId, fileName: input.fileName });
    const uploadUrl = await getFileStorage().createUploadUrl(key, {
        sizeBytes: input.sizeBytes,
        lifetimeSeconds: UPLOAD_LINK_LIFETIME_SECONDS,
    });

    if (uploadUrl === null) {
        return { assetId, uploadUrl: null, uploadHeaders: {} };
    }

    await scheduleEditAssetUploadSweep({ userId, assetId });
    return { assetId, uploadUrl, uploadHeaders: { "If-None-Match": "*" } };
}

/** The stored size and the real type from the first bytes; the browser's word counts for none. */
async function identifyStoredAsset(
    key: string,
    fileName: string,
): Promise<ReturnType<typeof identifyEditAssetHeader>> {
    const storage = getFileStorage();
    const sizeBytes = await storage.measureFile(key);

    if (sizeBytes === 0) {
        throw new UserFacingError(MISSING_FILE_MESSAGE);
    }

    if (sizeBytes > MAX_EDIT_ASSET_BYTES) {
        throw new UserFacingError(`Escolha um arquivo de até ${MAX_EDIT_ASSET_MEGABYTES} MB.`);
    }

    const header = await storage.readFileStart(key, {
        byteCount: EDIT_ASSET_HEADER_BYTES,
        signal: AbortSignal.timeout(HEADER_READ_TIMEOUT_MS),
    });
    return identifyEditAssetHeader(header, fileName);
}

/** A second confirm of a saved asset would remove its file; this one leaves a saved asset alone. */
async function discardUnsavedUpload(location: EditAssetLocation): Promise<void> {
    const { userId, assetId } = location;

    if ((await findFormatAsset(userId, assetId)) !== null) {
        return;
    }

    await getFileStorage()
        .deleteFolder(toEditAssetFolder({ userId, assetId }))
        .catch((cleanupError: unknown) => {
            logger.error({ cleanupError, assetId }, "Could not remove a refused edit asset upload");
        });
}

/** Checks what arrived in storage and queues it like an asset sent through the app. */
export async function confirmEditAssetUpload(
    userId: string,
    input: ConfirmEditAssetUpload,
): Promise<void> {
    const { assetId, fileName, format } = input;
    const location = { userId, assetId, fileName };

    if ((await findFormatAsset(userId, assetId)) !== null) {
        return;
    }

    const storageKey = toEditAssetKey(location);

    try {
        const { kind } = await identifyStoredAsset(storageKey, fileName);
        await ensureEditAssetQueue();
        await saveFormatAsset({ id: assetId, userId, format, kind, storageKey, name: fileName });
    } catch (error) {
        await discardUnsavedUpload(location);
        throw error;
    }
}
