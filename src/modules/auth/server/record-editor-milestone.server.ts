import { sql } from "drizzle-orm";
import { db } from "#/db/database.server";
import { editorMilestones } from "#/modules/auth/auth.schema";
import type { EditorMilestone, EditTimings } from "#/modules/auth/model/editor-milestone";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

type MilestoneInput = { userId: string; occurredAt?: Date } & (
    | { milestone: "first_ready"; timings: EditTimings }
    | { milestone: Exclude<EditorMilestone, "first_ready">; timings?: never }
);

/** A later retry cannot overwrite the first occurrence or its measurements. */
export async function recordEditorMilestone(
    input: MilestoneInput,
    database: Pick<Transaction, "insert"> = db,
): Promise<void> {
    const { userId, occurredAt, milestone, timings } = input;

    if (userId.trim().length === 0) {
        throw new Error("An editor milestone needs a user id");
    }

    await database
        .insert(editorMilestones)
        .values({
            userId,
            milestone,
            createdAt: occurredAt,
            ...timings,
        })
        .onConflictDoUpdate({
            target: [editorMilestones.userId, editorMilestones.milestone],
            set: { createdAt: sql`excluded.created_at`, ...timings },
            setWhere: sql`excluded.created_at < ${editorMilestones.createdAt}`,
        });
}
