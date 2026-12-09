import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { confirmEditAssetUpload } from "#/modules/viral-formats/server/direct-edit-asset-upload.server";
import { toEditAssetFolder } from "#/modules/viral-formats/server/edit-asset-upload-sweep.server";
import { createEditSession } from "#/modules/viral-formats/server/edit-session-commands.server";
import { editFormatAssets } from "#/modules/viral-formats/viral-formats.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

// Runs against the test database from .env.test: bun run test:integration

/** The signature and IHDR chunk of a 1 x 1 PNG: enough for its size to be read. */
const PNG_BYTES = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89,
]);

async function createPersonWithSession(): Promise<string> {
    const userId = randomUUID();
    await db.insert(user).values({
        id: userId,
        name: "Ana Teste",
        email: `asset-upload-${userId}@example.com`,
        emailVerified: true,
    });
    await createEditSession(userId, "split-screen");

    return userId;
}

/** Stands in for the browser's PUT to the signed link. */
async function storeUploadedFile(key: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    await getFileStorage().storeStream(key, new Blob([bytes]).stream());
}

describe("confirmEditAssetUpload", () => {
    afterAll(async () => {
        await db.$client.end();
    });

    it("queues a stored file whose first bytes match its type", async () => {
        const userId = await createPersonWithSession();
        const assetId = randomUUID();
        const folder = toEditAssetFolder({ userId, assetId });
        await storeUploadedFile(`${folder}/${assetId}.png`, PNG_BYTES);

        await confirmEditAssetUpload(userId, {
            format: "split-screen",
            assetId,
            fileName: "logo.png",
        });

        const [asset] = await db
            .select({ status: editFormatAssets.status, kind: editFormatAssets.kind })
            .from(editFormatAssets)
            .where(eq(editFormatAssets.id, assetId));
        expect(asset).toEqual({ status: "pending", kind: "image" });
    });

    it("refuses and removes a stored file that is not what its name says", async () => {
        const userId = await createPersonWithSession();
        const assetId = randomUUID();
        const key = `${toEditAssetFolder({ userId, assetId })}/${assetId}.png`;
        await storeUploadedFile(key, new TextEncoder().encode("<html></html>"));

        const confirming = confirmEditAssetUpload(userId, {
            format: "split-screen",
            assetId,
            fileName: "logo.png",
        });

        await expect(confirming).rejects.toThrow(UserFacingError);
        expect(await getFileStorage().measureFile(key)).toBe(0);
    });

    it("cannot confirm a file stored in another person's folder", async () => {
        const ownerId = await createPersonWithSession();
        const otherId = await createPersonWithSession();
        const assetId = randomUUID();
        await storeUploadedFile(
            `${toEditAssetFolder({ userId: ownerId, assetId })}/${assetId}.png`,
            PNG_BYTES,
        );

        const confirming = confirmEditAssetUpload(otherId, {
            format: "split-screen",
            assetId,
            fileName: "logo.png",
        });

        await expect(confirming).rejects.toThrow(UserFacingError);
    });
});
