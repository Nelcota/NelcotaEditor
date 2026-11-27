import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { expect, test } from "vitest";
import { db } from "#/db/database.server";
import { summarizeEditorActivation } from "#/modules/admin/server/admin-editor-activation.server";
import { ADMIN_ROLE, user } from "#/modules/auth/auth.schema";
import { recordEditorMilestone } from "#/modules/auth/server/record-editor-milestone.server";

test("measures the first 24 hours of completed tracked registrations once per account", async () => {
    const [activated, lateDownload, recent, untracked, admin] = Array.from({ length: 5 }, () =>
        randomUUID(),
    );

    if (
        activated === undefined ||
        lateDownload === undefined ||
        recent === undefined ||
        untracked === undefined ||
        admin === undefined
    ) {
        throw new Error("Five fixture accounts are required");
    }

    const createdAt = new Date("2080-08-10T00:00:00Z");
    const newAccount = {
        name: "Editor activation fixture",
        createdAt,
        editorTrackingStartedAt: createdAt,
    };
    const ids = [activated, lateDownload, recent, untracked, admin];
    await db
        .insert(user)
        .values(ids.map((id) => ({ ...newAccount, id, email: `${id}@example.com` })));

    try {
        await db
            .update(user)
            .set({ createdAt: new Date("2080-08-11T12:00:00Z") })
            .where(inArray(user.id, [recent]));
        await db
            .update(user)
            .set({ editorTrackingStartedAt: null })
            .where(inArray(user.id, [untracked]));
        await db
            .update(user)
            .set({ role: ADMIN_ROLE })
            .where(inArray(user.id, [admin]));
        const occurredAt = new Date("2080-08-10T01:00:00Z");
        const timings = { handoffWaitMs: 800, queueWaitMs: 120, renderDurationMs: 7_500 };
        await recordEditorMilestone({
            userId: activated,
            milestone: "claude_connected",
            occurredAt,
        });
        await recordEditorMilestone({ userId: activated, milestone: "first_upload", occurredAt });
        await recordEditorMilestone({
            userId: activated,
            milestone: "first_ready",
            occurredAt,
            timings,
        });
        await recordEditorMilestone({ userId: activated, milestone: "first_download", occurredAt });
        await recordEditorMilestone({
            userId: activated,
            milestone: "first_download",
            occurredAt: new Date("2080-08-11T01:00:00Z"),
        });
        await recordEditorMilestone({
            userId: lateDownload,
            milestone: "first_download",
            occurredAt: new Date("2080-08-11T01:00:00Z"),
        });

        expect(await summarizeEditorActivation(new Date("2080-08-12T00:00:00Z"))).toEqual({
            cohortDays: 30,
            signups: 2,
            connected: 1,
            uploaded: 1,
            ready: 1,
            downloaded: 1,
            medianTimings: timings,
        });
    } finally {
        await db.delete(user).where(inArray(user.id, ids));
    }
});
