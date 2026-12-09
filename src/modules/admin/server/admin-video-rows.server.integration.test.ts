import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "#/db/database.server";
import type { AdminVideoListInput } from "#/modules/admin/model/admin-search";
import { listAdminVideos } from "#/modules/admin/server/admin-video-rows.server";
import { user } from "#/modules/auth/auth.schema";
import { videos } from "#/modules/video-records/video-records.schema";

const ownerIds: Array<string> = [];

async function createOwnerWithVideos(titles: Array<string>): Promise<string> {
    const ownerId = randomUUID();
    ownerIds.push(ownerId);
    await db
        .insert(user)
        .values({ id: ownerId, name: "Admin list owner", email: `${ownerId}@example.com` });
    await db.insert(videos).values(
        titles.map((title) => ({
            id: randomUUID(),
            userId: ownerId,
            title,
            source: "upload" as const,
            requestedClipCount: 3,
            status: "failed" as const,
        })),
    );

    return ownerId;
}

function listInput(ownerId: string, query: string): AdminVideoListInput {
    return { filter: "failed", query, ownerId, page: 1 };
}

afterAll(async () => {
    for (const ownerId of ownerIds) {
        await db.delete(user).where(eq(user.id, ownerId));
    }
});

describe("listAdminVideos", () => {
    it("counts the same videos with or without a search on the owner", async () => {
        const ownerId = await createOwnerWithVideos(["Primeiro", "Segundo"]);

        const unfiltered = await listAdminVideos(listInput(ownerId, ""));
        const byOwnerEmail = await listAdminVideos(listInput(ownerId, ownerId));

        expect(unfiltered.totalCount).toBe(2);
        expect(byOwnerEmail.totalCount).toBe(2);
        expect(byOwnerEmail.videos.map((video) => video.title).toSorted()).toEqual([
            "Primeiro",
            "Segundo",
        ]);
    });

    it("counts only the videos whose title matches when the search names no owner", async () => {
        const ownerId = await createOwnerWithVideos(["Receita de bolo", "Viagem"]);

        const page = await listAdminVideos(listInput(ownerId, "bolo"));

        expect(page.totalCount).toBe(1);
        expect(page.videos.map((video) => video.title)).toEqual(["Receita de bolo"]);
    });
});
