import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { videos } from "#/modules/video-records/video-records.schema";
import type { EditStatus } from "#/modules/viral-formats/model/edit-status";
import { splitScreenPlanSchema } from "#/modules/viral-formats/model/split-screen-plan";
import {
    deleteUserEdit,
    renameUserEdit,
} from "#/modules/viral-formats/server/edit-commands.server";
import { edits } from "#/modules/viral-formats/viral-formats.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";

// Runs against the test database from .env.test: bun run test:integration

async function createPerson(): Promise<string> {
    const userId = randomUUID();
    await db.insert(user).values({
        id: userId,
        name: "Ana Teste",
        email: `edit-${userId}@example.com`,
        emailVerified: true,
    });

    return userId;
}

async function createEdit(userId: string, status: EditStatus): Promise<string> {
    const videoId = randomUUID();
    const editId = randomUUID();
    await db.insert(videos).values({
        id: videoId,
        userId,
        title: "Bruto",
        source: "upload",
        purpose: "format",
        requestedClipCount: 0,
        status: "done",
    });
    let outputPath: string | null = null;

    if (status === "done") {
        outputPath = `videos/${videoId}/edits/${editId}-1.mp4`;
        await getFileStorage().storeStream(outputPath, new Blob(["mp4"]).stream());
    }

    await db.insert(edits).values({
        id: editId,
        userId,
        videoId,
        title: "Antes",
        format: "split-screen",
        status,
        plan: splitScreenPlanSchema.parse({
            videoId,
            title: "Antes",
            takes: [{ start: 1, end: 6 }],
            panels: [{ kind: "fullscreen", at: 0 }],
        }),
        outputPath,
    });

    return editId;
}

async function findEdit(editId: string): Promise<{ title: string; outputPath: string | null }> {
    const [edit] = await db
        .select({ title: edits.title, outputPath: edits.outputPath })
        .from(edits)
        .where(eq(edits.id, editId));

    if (edit === undefined) {
        throw new Error(`Edit ${editId} is missing`);
    }

    return edit;
}

async function countEdits(editId: string): Promise<number> {
    const rows = await db.select({ id: edits.id }).from(edits).where(eq(edits.id, editId));
    return rows.length;
}

afterAll(async () => {
    await db.$client.end();
});

describe("renameUserEdit", () => {
    it("renames the person's own edit", async () => {
        const userId = await createPerson();
        const editId = await createEdit(userId, "queued");

        await renameUserEdit({ userId, editId }, "Depois");

        expect((await findEdit(editId)).title).toBe("Depois");
    });

    it("answers as not found for another person's edit and keeps its name", async () => {
        const ownerId = await createPerson();
        const otherId = await createPerson();
        const editId = await createEdit(ownerId, "done");

        await expect(renameUserEdit({ userId: otherId, editId }, "Roubado")).rejects.toThrow(
            "Esta edição não existe mais.",
        );
        expect((await findEdit(editId)).title).toBe("Antes");
    });
});

describe("deleteUserEdit", () => {
    it("deletes a finished edit and its file", async () => {
        const userId = await createPerson();
        const editId = await createEdit(userId, "done");
        const { outputPath } = await findEdit(editId);

        await deleteUserEdit({ userId, editId });

        expect(await countEdits(editId)).toBe(0);
        expect(await getFileStorage().measureFile(outputPath ?? "")).toBe(0);
    });

    it("deletes a failed edit", async () => {
        const userId = await createPerson();
        const editId = await createEdit(userId, "failed");

        await deleteUserEdit({ userId, editId });

        expect(await countEdits(editId)).toBe(0);
    });

    it("keeps an edit that is still being made", async () => {
        const userId = await createPerson();
        const editId = await createEdit(userId, "rendering");

        await expect(deleteUserEdit({ userId, editId })).rejects.toThrow(
            "Esta edição ainda está sendo feita.",
        );
        expect(await countEdits(editId)).toBe(1);
    });

    it("answers as not found for another person's edit and keeps it", async () => {
        const ownerId = await createPerson();
        const otherId = await createPerson();
        const editId = await createEdit(ownerId, "done");

        await expect(deleteUserEdit({ userId: otherId, editId })).rejects.toThrow(
            "Esta edição não existe mais.",
        );
        expect(await countEdits(editId)).toBe(1);
    });
});
