import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "#/db/database.server";
import { editFormatAssets, edits } from "#/modules/viral-formats/viral-formats.schema";
import { getEnvironment } from "#/shared/server/env.server";

const EDITS_WORK_FOLDER = "edits";
/** `<edit id>-<attempt>`; the id is a UUID, so the attempt is what follows the last dash. */
const WORKSPACE_NAME_PATTERN = /^([0-9a-f-]{36})-(\d+)$/;
const ASSET_WORKSPACE_PREFIX = "asset-";
/** `asset-<asset id>-<random suffix>`. */
const ASSET_WORKSPACE_PATTERN = /^asset-([0-9a-f-]{36})-\w+$/;

function resolveEditWorkspacesRoot(): string {
    return path.resolve(getEnvironment().WORK_DIR, EDITS_WORK_FOLDER);
}

/** One folder per render attempt, so a retry never shares files with an attempt still cleaning up. */
export function resolveEditWorkspace(editId: string, attempt: number): string {
    return path.join(resolveEditWorkspacesRoot(), `${editId}-${attempt}`);
}

/**
 * A folder of its own for one attempt at an edit asset, under WORK_DIR so a worker start sweeps
 * it if the worker dies first. The random suffix keeps a retry apart from an attempt still
 * cleaning up.
 */
export async function createEditAssetWorkspace(assetId: string): Promise<string> {
    const root = resolveEditWorkspacesRoot();
    await mkdir(root, { recursive: true });
    return await mkdtemp(path.join(root, `${ASSET_WORKSPACE_PREFIX}${assetId}-`));
}

async function listRenderingAttempts(names: Array<string>): Promise<Set<string>> {
    const editIds = names.flatMap((name) => WORKSPACE_NAME_PATTERN.exec(name)?.[1] ?? []);

    if (editIds.length === 0) {
        return new Set();
    }

    const rows = await db
        .select({ id: edits.id, renderAttempt: edits.renderAttempt })
        .from(edits)
        .where(and(inArray(edits.id, editIds), eq(edits.status, "rendering")));
    return new Set(rows.map((row) => `${row.id}-${row.renderAttempt}`));
}

async function listPendingAssets(names: Array<string>): Promise<Set<string>> {
    const assetIds = names.flatMap((name) => ASSET_WORKSPACE_PATTERN.exec(name)?.[1] ?? []);

    if (assetIds.length === 0) {
        return new Set();
    }

    const rows = await db
        .select({ id: editFormatAssets.id })
        .from(editFormatAssets)
        .where(and(inArray(editFormatAssets.id, assetIds), eq(editFormatAssets.status, "pending")));
    return new Set(rows.map((row) => row.id));
}

/** The folder belongs to a render still running or an asset still being prepared. */
function isWorkspaceInUse(name: string, inUse: InUseWorkspaces): boolean {
    const assetId = ASSET_WORKSPACE_PATTERN.exec(name)?.[1];

    if (assetId !== undefined) {
        return inUse.pendingAssets.has(assetId);
    }

    return inUse.renderingAttempts.has(name);
}

interface InUseWorkspaces {
    renderingAttempts: Set<string>;
    pendingAssets: Set<string>;
}

/**
 * On start, removes the folders of renders and asset runs that died with a worker. Replicas may
 * share WORK_DIR, so the folder of an attempt still rendering, or of an asset still pending,
 * stays; recovery restarts or fails it, and its folder goes at a later start.
 */
export async function removeAbandonedEditWorkspaces(): Promise<void> {
    const root = resolveEditWorkspacesRoot();
    await mkdir(root, { recursive: true });
    const names = await readdir(root);

    if (names.length === 0) {
        return;
    }

    const inUse = {
        renderingAttempts: await listRenderingAttempts(names),
        pendingAssets: await listPendingAssets(names),
    };

    for (const name of names) {
        if (isWorkspaceInUse(name, inUse) === false) {
            await rm(path.join(root, name), { recursive: true, force: true });
        }
    }
}
