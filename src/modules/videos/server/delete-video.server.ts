import { holdUploadOfDeletedVideo } from "#/modules/videos/server/pending-uploads.server";
import {
    enqueueVideoFolderDeletion,
    ensureVideoFolderDeletionQueue,
} from "#/modules/videos/server/video-folder-deletion-queue.server";
import { runVideoStartTransaction } from "#/modules/videos/server/video-start-transaction.server";
import { deleteStoppedVideoRow } from "#/modules/video-records/server/stop-video.server";
import type { Video } from "#/modules/video-records/video-records.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { logger } from "#/shared/server/logger.server";
import { getVideoDirectory } from "#/shared/server/storage.server";

/** The row is already gone, so a store failure here must not turn the delete into an error. */
async function deleteFolderLeavingFailuresToJob(videoId: string): Promise<void> {
    try {
        await getFileStorage().deleteFolder(getVideoDirectory(videoId));
    } catch (error) {
        logger.warn({ videoId, error }, "Video folder not deleted yet; its job retries");
    }
}

/**
 * Deletes a stopped video and its files. Its upload link may still be valid, so the space stays
 * held and the folder is swept again once the link can no longer write. The row, the hold and a
 * job that deletes the folder with retries change together under the owner's start lock, so no
 * upload starts in space that is only free for a moment and no folder outlives its row. The files
 * also go right after the commit, so they rarely wait for the job. The caller checks who may
 * delete it.
 */
export async function deleteVideoCoveringUploadLink(
    video: Pick<Video, "id" | "userId">,
): Promise<void> {
    await ensureVideoFolderDeletionQueue();
    await runVideoStartTransaction(video.userId, async ({ transaction, jobDatabase }) => {
        const deletedVideo = await deleteStoppedVideoRow(video, transaction);
        await holdUploadOfDeletedVideo(deletedVideo, transaction);
        await enqueueVideoFolderDeletion(deletedVideo.id, jobDatabase);
    });
    await deleteFolderLeavingFailuresToJob(video.id);
}
