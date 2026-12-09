import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { clips } from "#/modules/clips/clips.schema";
import { videos } from "#/modules/video-records/video-records.schema";
import { summarizeUsage } from "#/modules/videos/server/usage-summary.server";

const userIds: Array<string> = [];

async function createTestUser(): Promise<string> {
    const userId = randomUUID();
    userIds.push(userId);
    await db.insert(user).values({ id: userId, name: "Usage", email: `${userId}@example.com` });

    return userId;
}

async function insertVideo(
    userId: string,
    video: { status: "done" | "failed"; durationSeconds: number },
): Promise<string> {
    const videoId = randomUUID();
    await db.insert(videos).values({
        id: videoId,
        userId,
        title: "Usage video",
        source: "upload",
        requestedClipCount: 3,
        ...video,
    });

    return videoId;
}

afterAll(async () => {
    for (const userId of userIds) {
        await db.delete(user).where(eq(user.id, userId));
    }
});

describe("summarizeUsage", () => {
    it("counts the user's videos and clips by status and month, not another user's", async () => {
        const userId = await createTestUser();
        const otherUserId = await createTestUser();
        const doneVideoId = await insertVideo(userId, { status: "done", durationSeconds: 120 });
        await insertVideo(userId, { status: "failed", durationSeconds: 30 });
        const otherVideoId = await insertVideo(otherUserId, {
            status: "done",
            durationSeconds: 60,
        });
        const clip = { reason: "Test reason", startSeconds: 0, endSeconds: 20, score: 80 };
        await db.insert(clips).values([
            {
                ...clip,
                videoId: doneVideoId,
                position: 0,
                title: "Agora",
                status: "done",
                outputPath: "a.mp4",
            },
            {
                ...clip,
                videoId: doneVideoId,
                position: 1,
                title: "Antigo",
                status: "done",
                outputPath: "b.mp4",
                createdAt: sql`'2000-01-01 12:00:00+00'::timestamptz`,
            },
            { ...clip, videoId: doneVideoId, position: 2, title: "Falhou", status: "failed" },
            {
                ...clip,
                videoId: otherVideoId,
                position: 0,
                title: "Alheio",
                status: "done",
                outputPath: "c.mp4",
            },
        ]);

        const usage = await summarizeUsage(userId);

        expect(usage).toMatchObject({
            videoCount: 2,
            readyVideoCount: 1,
            processedSeconds: 120,
            selectedClipCount: 3,
            readyClipCount: 2,
            clipsThisMonth: 1,
        });
    });
});
