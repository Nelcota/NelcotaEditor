import { randomUUID } from "node:crypto";
import path from "node:path";
import {
    findVideoExtension,
    UNSUPPORTED_VIDEO_MESSAGE,
} from "#/modules/videos/model/describe-file-problem";
import { resolveUploadTitle } from "#/modules/videos/model/resolve-upload-title";
import type { StartVideoUploadInput } from "#/modules/videos/model/video-upload-input";
import {
    UPLOAD_RESERVATION_MILLISECONDS,
    summarizePendingUploads,
} from "#/modules/videos/server/pending-uploads.server";
import { assertCanStartVideoFor } from "#/modules/videos/server/processing-limit.server";
import { assertStorageAvailable } from "#/modules/videos/server/storage-quota.server";
import { runVideoStartTransaction } from "#/modules/videos/server/video-start-transaction.server";
import { videoUploads } from "#/modules/videos/videos.schema";
import type { VideoUpload } from "#/modules/videos/videos.schema";
import { MAX_UPLOAD_BYTES } from "#/modules/video-records/model/upload-limits";
import type { VideoPurpose } from "#/modules/video-records/model/video-status";
import { getVideoDirectory } from "#/shared/server/storage.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

const SOURCE_FILE_NAME = "source";

/** What the server reserves: the browser's declaration plus what the video is for (clips if unsaid). */
export interface ReserveVideoUploadInput extends StartVideoUploadInput {
    purpose?: VideoPurpose;
}

export class UploadTooLargeError extends UserFacingError {
    constructor(message = "O arquivo passa do limite de 5 GB. Escolha um arquivo menor.") {
        super(message);
        this.name = "UploadTooLargeError";
    }
}

export class UnsupportedVideoFormatError extends UserFacingError {
    constructor() {
        super(UNSUPPORTED_VIDEO_MESSAGE);
        this.name = "UnsupportedVideoFormatError";
    }
}

class UploadNotReservedError extends Error {
    constructor(uploadId: string) {
        super(`Insert of upload ${uploadId} returned no row`);
        this.name = "UploadNotReservedError";
    }
}

function readExtension(fileName: string): string {
    const extension = findVideoExtension(fileName);

    if (extension === null) {
        throw new UnsupportedVideoFormatError();
    }

    return extension;
}

/**
 * Grants the upload its space and processing slot before a byte is sent. The row is the
 * reservation: parallel uploads of the same person see it, whichever server they reach.
 *
 * @throws {TooManyVideosInProgressError} When the person has no free processing slot.
 * @throws {StorageQuotaExceededError} When the declared size does not fit in the free space.
 */
export async function reserveVideoUpload(
    userId: string,
    input: ReserveVideoUploadInput,
): Promise<VideoUpload> {
    const sizeBytes = input.sizeBytes;
    const purpose = input.purpose ?? "clips";

    if (Number.isSafeInteger(sizeBytes) === false || sizeBytes <= 0) {
        throw new RangeError("Upload size must be a positive whole number of bytes");
    }

    if (sizeBytes > MAX_UPLOAD_BYTES) {
        throw new UploadTooLargeError();
    }

    const uploadId = randomUUID();
    const sourcePath = path.posix.join(
        getVideoDirectory(uploadId),
        `${SOURCE_FILE_NAME}${readExtension(input.fileName)}`,
    );

    return runVideoStartTransaction(userId, async ({ transaction }) => {
        const pending = await summarizePendingUploads(userId, transaction, null);
        await assertCanStartVideoFor({ userId, purpose, pending }, transaction);
        await assertStorageAvailable(
            { userId, incomingBytes: sizeBytes, reservedBytes: pending.bytes },
            transaction,
        );
        const rows = await transaction
            .insert(videoUploads)
            .values({
                id: uploadId,
                userId,
                sourcePath,
                declaredBytes: sizeBytes,
                title: resolveUploadTitle(input.fileName, input.title),
                purpose,
                requestedClipCount: input.clipCount,
                clipLength: input.clipLength,
                transcriptionLanguage: input.language,
                expiresAt: new Date(Date.now() + UPLOAD_RESERVATION_MILLISECONDS),
            })
            .returning();
        const upload = rows[0];

        if (upload === undefined) {
            throw new UploadNotReservedError(uploadId);
        }

        return upload;
    });
}
