import { randomUUID } from "node:crypto";
import { and, asc, count, eq, ne, sql } from "drizzle-orm";
import { fromDrizzle } from "pg-boss";
import { db } from "#/db/database.server";
import { MAX_EDIT_ASSETS } from "#/modules/viral-formats/model/edit-format-asset";
import type {
    EditAssetUpload,
    EditFormatAsset,
    QueuedEditAsset,
} from "#/modules/viral-formats/model/edit-format-asset";
import type { EditFormat } from "#/modules/viral-formats/model/edit-status";
import {
    ensureEditAssetQueue,
    EDIT_ASSET_QUEUE,
} from "#/modules/viral-formats/server/edit-asset-queue.server";
import { identifyEditAsset } from "#/modules/viral-formats/server/identify-edit-asset.server";
import { editFormatAssets, editSessions } from "#/modules/viral-formats/viral-formats.schema";
import type { StoredEditFormatAsset } from "#/modules/viral-formats/viral-formats.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { getEditAssetDirectory } from "#/shared/server/storage.server";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { logger } from "#/shared/server/logger.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

const ASSET_COLUMNS = {
    id: editFormatAssets.id,
    name: editFormatAssets.name,
    kind: editFormatAssets.kind,
    status: editFormatAssets.status,
};

export async function listFormatAssets(
    userId: string,
    format: EditFormat,
): Promise<Array<EditFormatAsset>> {
    return await db
        .select(ASSET_COLUMNS)
        .from(editFormatAssets)
        .where(and(eq(editFormatAssets.userId, userId), eq(editFormatAssets.format, format)))
        .orderBy(asc(editFormatAssets.createdAt), asc(editFormatAssets.id))
        .limit(MAX_EDIT_ASSETS);
}

export async function listQueuedFormatAssets(
    userId: string,
    format: EditFormat,
): Promise<Array<QueuedEditAsset>> {
    return await db
        .select({
            id: editFormatAssets.id,
            name: editFormatAssets.name,
            kind: editFormatAssets.kind,
            transcript: editFormatAssets.transcript,
        })
        .from(editFormatAssets)
        .where(
            and(
                eq(editFormatAssets.userId, userId),
                eq(editFormatAssets.format, format),
                eq(editFormatAssets.status, "ready"),
            ),
        )
        .orderBy(asc(editFormatAssets.createdAt))
        .limit(MAX_EDIT_ASSETS);
}

export async function findFormatAsset(
    userId: string,
    assetId: string,
): Promise<StoredEditFormatAsset | null> {
    const [asset] = await db
        .select()
        .from(editFormatAssets)
        .where(and(eq(editFormatAssets.userId, userId), eq(editFormatAssets.id, assetId)));

    return asset ?? null;
}

export async function assertAssetCapacity(userId: string, format: EditFormat): Promise<void> {
    const sessions = await db
        .select({ id: editSessions.id })
        .from(editSessions)
        .where(and(eq(editSessions.userId, userId), eq(editSessions.format, format)))
        .limit(1);

    if (sessions.length === 0) {
        throw new UserFacingError("Abra o formato antes de adicionar arquivos.");
    }

    const [row] = await db
        .select({ total: count() })
        .from(editFormatAssets)
        .where(
            and(
                eq(editFormatAssets.userId, userId),
                eq(editFormatAssets.format, format),
                ne(editFormatAssets.status, "failed"),
            ),
        );

    if ((row?.total ?? 0) >= MAX_EDIT_ASSETS) {
        throw new UserFacingError(
            `Cada formato aceita até ${MAX_EDIT_ASSETS} arquivos de contexto.`,
        );
    }
}

export async function saveFormatAsset(
    asset: typeof editFormatAssets.$inferInsert & { id: string },
): Promise<void> {
    const jobQueue = await getJobQueue();
    await db.transaction(async (transaction) => {
        await transaction.execute(
            sql`select pg_advisory_xact_lock(hashtext(${`edit-assets:${asset.userId}:${asset.format}`}))`,
        );
        await transaction
            .delete(editFormatAssets)
            .where(
                and(
                    eq(editFormatAssets.userId, asset.userId),
                    eq(editFormatAssets.format, asset.format),
                    eq(editFormatAssets.status, "failed"),
                ),
            );
        const [row] = await transaction
            .select({ total: count() })
            .from(editFormatAssets)
            .where(
                and(
                    eq(editFormatAssets.userId, asset.userId),
                    eq(editFormatAssets.format, asset.format),
                ),
            );

        if ((row?.total ?? 0) >= MAX_EDIT_ASSETS) {
            throw new UserFacingError(
                `Cada formato aceita até ${MAX_EDIT_ASSETS} arquivos de contexto.`,
            );
        }

        await transaction.insert(editFormatAssets).values(asset);
        const jobId = await jobQueue.send(
            EDIT_ASSET_QUEUE,
            { assetId: asset.id },
            {
                db: fromDrizzle(transaction, sql),
                singletonKey: asset.id,
            },
        );

        if (jobId === null) {
            throw new Error("Queuing the edit asset returned no job");
        }
    });
}

export async function uploadFormatAsset(userId: string, input: EditAssetUpload): Promise<void> {
    const { file, format } = input;
    await assertAssetCapacity(userId, format);
    const { kind, extension } = await identifyEditAsset(file);
    await ensureEditAssetQueue();
    const id = randomUUID();
    const storageKey = `${getEditAssetDirectory(userId)}/${id}/${id}.${extension}`;
    const storage = getFileStorage();
    await storage.storeStream(storageKey, file.stream());

    try {
        await saveFormatAsset({
            id,
            userId,
            format,
            kind,
            storageKey,
            name: file.name.slice(0, 255),
        });
    } catch (error) {
        await storage.deleteFile(storageKey).catch((cleanupError: unknown) => {
            logger.error(
                { cleanupError, assetId: id },
                "Could not remove an unregistered edit asset",
            );
        });
        throw error;
    }
}
