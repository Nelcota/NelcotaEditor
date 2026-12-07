import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { authMiddleware } from "#/modules/auth/server/auth-middleware";
import { editorAccessMiddleware } from "#/modules/billing/server/editor-access-middleware";
import {
    createEditSessionInputSchema,
    editWorkspaceInputSchema,
    queueEditSessionInputSchema,
    sessionNoteInputSchema,
    sessionVideoInputSchema,
} from "#/modules/viral-formats/model/edit-session";
import type { EditHistory } from "#/modules/viral-formats/model/edit-history";
import type { EditWorkspace } from "#/modules/viral-formats/model/edit-session";
import {
    addSessionNote,
    addSessionVideo,
    createEditSession,
    queueEditSession,
} from "#/modules/viral-formats/server/edit-session-commands.server";
import {
    findUserEditWorkspace,
    listUserEditHistory,
    listUserEditWorkspaces,
} from "#/modules/viral-formats/server/edit-session-queries.server";
import { retrySessionEdit } from "#/modules/viral-formats/server/retry-session-edit.server";

const retryEditInputSchema = z.object({ editId: z.uuid() });

export const retryMySessionEdit = createServerFn({ method: "POST" })
    .middleware([authMiddleware])
    .validator(retryEditInputSchema)
    .handler(async ({ context, data }): Promise<boolean> =>
        retrySessionEdit(context.user.id, data.editId),
    );

export const createMyEditSession = createServerFn({ method: "POST" })
    .middleware([editorAccessMiddleware])
    .validator(createEditSessionInputSchema)
    .handler(async ({ context, data }): Promise<{ sessionId: string }> => ({
        sessionId: await createEditSession(context.user.id, data.format),
    }));

export const openMyEditWorkspace = createServerFn({ method: "POST" })
    .middleware([editorAccessMiddleware])
    .validator(createEditSessionInputSchema)
    .handler(async ({ context, data }): Promise<{ sessionId: string }> => {
        const userId = context.user.id;
        const workspaces = await listUserEditWorkspaces(userId);
        const workspace = workspaces.find((item) => item.format === data.format);

        if (workspace !== undefined) {
            return { sessionId: workspace.id };
        }

        return { sessionId: await createEditSession(userId, data.format) };
    });

export const listMyEditHistory = createServerFn({ method: "GET" })
    .middleware([authMiddleware])
    .handler(async ({ context }): Promise<EditHistory> => listUserEditHistory(context.user.id));

/** Null for a missing batch and for another person's: the route answers both with a 404. */
export const getMyEditSession = createServerFn({ method: "GET" })
    .middleware([authMiddleware])
    .validator(editWorkspaceInputSchema)
    .handler(async ({ context, data }): Promise<EditWorkspace | null> =>
        findUserEditWorkspace(context.user.id, data.sessionId, data.batchId),
    );

export const addVideoToMyEditSession = createServerFn({ method: "POST" })
    .middleware([editorAccessMiddleware])
    .validator(sessionVideoInputSchema)
    .handler(async ({ context, data }): Promise<void> => addSessionVideo(context.user.id, data));

export const addNoteToMyEditSession = createServerFn({ method: "POST" })
    .middleware([editorAccessMiddleware])
    .validator(sessionNoteInputSchema)
    .handler(async ({ context, data }): Promise<void> => addSessionNote(context.user.id, data));

export const queueMyEditSession = createServerFn({ method: "POST" })
    .middleware([editorAccessMiddleware])
    .validator(queueEditSessionInputSchema)
    .handler(async ({ context, data }): Promise<void> =>
        queueEditSession(context.user.id, data.sessionId, data.adjustment),
    );
