import { and, eq, inArray } from "drizzle-orm";
import { db } from "#/db/database.server";
import { edits } from "#/modules/viral-formats/viral-formats.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { logger } from "#/shared/server/logger.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

/** Another person's edit answers the same as one that never existed. */
const EDIT_NOT_FOUND_MESSAGE = "Esta edição não existe mais. Atualize a página.";
const EDIT_IN_PROGRESS_MESSAGE =
    "Esta edição ainda está sendo feita. Espere ficar pronta para excluir.";

/** A render in flight writes its file and its row at the end, so only settled edits go. */
const DELETABLE_STATUSES = ["done", "failed"] as const;

interface EditCommand {
    userId: string;
    editId: string;
}

/** @throws {UserFacingError} When the person has no edit with this id. */
export async function renameUserEdit(command: EditCommand, title: string): Promise<void> {
    const { userId, editId } = command;
    const renamed = await db
        .update(edits)
        .set({ title })
        .where(and(eq(edits.id, editId), eq(edits.userId, userId)))
        .returning({ id: edits.id });

    if (renamed.length === 0) {
        throw new UserFacingError(EDIT_NOT_FOUND_MESSAGE);
    }
}

async function explainKeptEdit(command: EditCommand): Promise<UserFacingError> {
    const [kept] = await db
        .select({ id: edits.id })
        .from(edits)
        .where(and(eq(edits.id, command.editId), eq(edits.userId, command.userId)));

    if (kept === undefined) {
        return new UserFacingError(EDIT_NOT_FOUND_MESSAGE);
    }

    return new UserFacingError(EDIT_IN_PROGRESS_MESSAGE);
}

/** The row is already gone; a file left behind goes with its video's folder later. */
async function deleteOutputFile(editId: string, outputPath: string): Promise<void> {
    try {
        await getFileStorage().deleteFile(outputPath);
    } catch (error) {
        logger.warn({ editId, error }, "Edit file not deleted; it goes with its video's folder");
    }
}

/**
 * Deletes a finished or failed edit and its file. The status is checked in the same statement,
 * so a retry that starts in between keeps the edit. Storage use is summed from the rows, so the
 * space is free as soon as the row goes.
 *
 * @throws {UserFacingError} When the person has no such edit, or it is still being made.
 */
export async function deleteUserEdit(command: EditCommand): Promise<void> {
    const { userId, editId } = command;
    const [deleted] = await db
        .delete(edits)
        .where(
            and(
                eq(edits.id, editId),
                eq(edits.userId, userId),
                inArray(edits.status, DELETABLE_STATUSES),
            ),
        )
        .returning({ outputPath: edits.outputPath });

    if (deleted === undefined) {
        throw await explainKeptEdit(command);
    }

    logger.info({ userId, editId }, "edit deleted");

    if (deleted.outputPath !== null) {
        await deleteOutputFile(editId, deleted.outputPath);
    }
}
