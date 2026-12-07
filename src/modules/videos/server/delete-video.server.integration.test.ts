import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { deleteVideoCoveringUploadLink } from "#/modules/videos/server/delete-video.server";
import { storeVideoUpload } from "#/modules/videos/server/store-video-upload.server";
import { VIDEO_FOLDER_DELETION_QUEUE } from "#/modules/videos/server/video-folder-deletion-queue.server";
import { videos } from "#/modules/video-records/video-records.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

// Runs against the test database from .env.test: bun run test:integration

const SOURCE_BYTES = 16;

async function createTestUser(): Promise<string> {
    const userId = randomUUID();
    await db.insert(user).values({
        id: userId,
        name: "Test account",
        email: `${userId}@example.com`,
        emailVerified: false,
    });

    return userId;
}

function streamOfBytes(byteCount: number): ReadableStream<Uint8Array> {
    return new ReadableStream({
        start(controller) {
            controller.enqueue(new Uint8Array(byteCount));
            controller.close();
        },
    });
}

async function insertFinishedVideo(userId: string): Promise<string> {
    const videoId = randomUUID();
    const sourcePath = `videos/${videoId}/source.mp4`;
    await db.insert(videos).values({
        id: videoId,
        userId,
        title: "Finished video",
        source: "upload",
        sourcePath,
        sourceBytes: SOURCE_BYTES,
        requestedClipCount: 3,
        status: "done",
    });
    await storeVideoUpload(streamOfBytes(SOURCE_BYTES), {
        sourcePath,
        maxBytes: SOURCE_BYTES,
    });

    return videoId;
}

async function countVideos(videoId: string): Promise<number> {
    const rows = await db.select({ id: videos.id }).from(videos).where(eq(videos.id, videoId));
    return rows.length;
}

async function countFolderDeletionJobs(videoId: string): Promise<number> {
    const result = await db.execute(
        sql`select 1 from pgboss.job where name = ${VIDEO_FOLDER_DELETION_QUEUE} and data->>'videoId' = ${videoId}`,
    );

    return result.rows.length;
}

describe("deleteVideoCoveringUploadLink", () => {
    afterAll(async () => {
        const jobQueue = await getJobQueue();
        await jobQueue.stop({ graceful: false });
        await db.$client.end();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("deletes the video and its folder", async () => {
        const userId = await createTestUser();
        const videoId = await insertFinishedVideo(userId);

        await deleteVideoCoveringUploadLink({ id: videoId, userId });

        expect(await countVideos(videoId)).toBe(0);
        expect(await getFileStorage().measureFile(`videos/${videoId}/source.mp4`)).toBe(0);
    });

    it("queues a retried folder deletion with the deleted row", async () => {
        const userId = await createTestUser();
        const videoId = await insertFinishedVideo(userId);

        await deleteVideoCoveringUploadLink({ id: videoId, userId });

        expect(await countFolderDeletionJobs(videoId)).toBe(1);
    });

    it("answers the delete as done when the store fails after the commit", async () => {
        const userId = await createTestUser();
        const videoId = await insertFinishedVideo(userId);
        vi.spyOn(getFileStorage(), "deleteFolder").mockRejectedValue(new Error("store down"));

        await deleteVideoCoveringUploadLink({ id: videoId, userId });

        expect(await countVideos(videoId)).toBe(0);
        expect(await countFolderDeletionJobs(videoId)).toBe(1);
    });

    it("queues no folder deletion when another person asks to delete the video", async () => {
        const ownerId = await createTestUser();
        const otherId = await createTestUser();
        const videoId = await insertFinishedVideo(ownerId);

        const run = deleteVideoCoveringUploadLink({ id: videoId, userId: otherId });

        await expect(run).rejects.toThrow(UserFacingError);
        expect(await countFolderDeletionJobs(videoId)).toBe(0);
    });
});
