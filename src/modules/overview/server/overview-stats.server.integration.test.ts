import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { clips } from "#/modules/clips/clips.schema";
import { summarizeOverview } from "#/modules/overview/server/overview-stats.server";
import type { VideoStatus } from "#/modules/video-records/model/video-status";
import { videos } from "#/modules/video-records/video-records.schema";

const userIds: Array<string> = [];

async function createTestUser(): Promise<string> {
    const userId = randomUUID();
    userIds.push(userId);
    await db.insert(user).values({ id: userId, name: "Overview", email: `${userId}@example.com` });

    return userId;
}

async function insertVideo(userId: string, status: VideoStatus): Promise<string> {
    const videoId = randomUUID();
    await db.insert(videos).values({
        id: videoId,
        userId,
        title: "Overview video",
        source: "upload",
        requestedClipCount: 3,
        status,
    });

    return videoId;
}

async function insertClip(videoId: string, status: "done" | "failed"): Promise<void> {
    await db.insert(clips).values({
        videoId,
        position: 0,
        title: "Corte",
        reason: "Test reason",
        startSeconds: 0,
        endSeconds: 20,
        score: 80,
        status,
        outputPath: `videos/${videoId}/clips/0.mp4`,
    });
}

afterAll(async () => {
    for (const userId of userIds) {
        await db.delete(user).where(eq(user.id, userId));
    }
});

describe("summarizeOverview", () => {
    it("counts the funnel and the videos in progress from the user's videos only", async () => {
        const userId = await createTestUser();
        const otherUserId = await createTestUser();
        await insertClip(await insertVideo(userId, "done"), "done");
        await insertClip(await insertVideo(userId, "done"), "failed");
        await insertVideo(userId, "failed");
        await insertVideo(userId, "transcribing");
        await insertClip(await insertVideo(otherUserId, "done"), "done");
        await insertVideo(otherUserId, "queued");

        const stats = await summarizeOverview(userId, 7);

        expect(stats.hasAnyVideo).toBe(true);
        expect(stats.inProgressCount).toBe(1);
        expect(stats.funnel).toEqual({ sent: 3, transcribed: 0, selected: 2, ready: 1 });
    });

    it("reports no videos for a user who never sent one", async () => {
        const userId = await createTestUser();

        const stats = await summarizeOverview(userId, 30);

        expect(stats.hasAnyVideo).toBe(false);
        expect(stats.inProgressCount).toBe(0);
        expect(stats.funnel).toEqual({ sent: 0, transcribed: 0, selected: 0, ready: 0 });
    });
});
