import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "#/db/database.server";
import { edits } from "#/modules/viral-formats/viral-formats.schema";
import { getEnvironment } from "#/shared/server/env.server";

const EDITS_WORK_FOLDER = "edits";
/** `<edit id>-<attempt>`; the id is a UUID, so the attempt is what follows the last dash. */
const WORKSPACE_NAME_PATTERN = /^([0-9a-f-]{36})-(\d+)$/;

function resolveEditWorkspacesRoot(): string {
    return path.resolve(getEnvironment().WORK_DIR, EDITS_WORK_FOLDER);
}

/** One folder per render attempt, so a retry never shares files with an attempt still cleaning up. */
export function resolveEditWorkspace(editId: string, attempt: number): string {
    return path.join(resolveEditWorkspacesRoot(), `${editId}-${attempt}`);
}

async function listRenderingAttempts(editIds: Array<string>): Promise<Set<string>> {
    const rows = await db
        .select({ id: edits.id, renderAttempt: edits.renderAttempt })
        .from(edits)
        .where(and(inArray(edits.id, editIds), eq(edits.status, "rendering")));
    return new Set(rows.map((row) => `${row.id}-${row.renderAttempt}`));
}

/**
 * On start, removes the folders of renders that died with a worker. Replicas may share WORK_DIR,
 * so the folder of an attempt still rendering stays; recovery restarts or fails that attempt, and
 * its folder goes at a later start.
 */
export async function removeAbandonedEditWorkspaces(): Promise<void> {
    const root = resolveEditWorkspacesRoot();
    await mkdir(root, { recursive: true });
    const names = await readdir(root);

    if (names.length === 0) {
        return;
    }

    const editIds = names.flatMap((name) => WORKSPACE_NAME_PATTERN.exec(name)?.[1] ?? []);
    let rendering = new Set<string>();

    if (editIds.length > 0) {
        rendering = await listRenderingAttempts(editIds);
    }

    for (const name of names) {
        if (rendering.has(name) === false) {
            await rm(path.join(root, name), { recursive: true, force: true });
        }
    }
}
