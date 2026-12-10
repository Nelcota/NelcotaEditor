import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "#/modules/auth/server/auth-middleware";
import {
    deleteEditInputSchema,
    renameEditInputSchema,
} from "#/modules/viral-formats/model/edit-commands";
import {
    deleteUserEdit,
    renameUserEdit,
} from "#/modules/viral-formats/server/edit-commands.server";

/** No subscription check: a person keeps naming and removing what is already theirs. */
export const renameMyEdit = createServerFn({ method: "POST" })
    .middleware([authMiddleware])
    .validator(renameEditInputSchema)
    .handler(async ({ context, data }): Promise<void> => {
        await renameUserEdit({ userId: context.user.id, editId: data.editId }, data.title);
    });

export const deleteMyEdit = createServerFn({ method: "POST" })
    .middleware([authMiddleware])
    .validator(deleteEditInputSchema)
    .handler(async ({ context, data }): Promise<void> => {
        await deleteUserEdit({ userId: context.user.id, editId: data.editId });
    });
