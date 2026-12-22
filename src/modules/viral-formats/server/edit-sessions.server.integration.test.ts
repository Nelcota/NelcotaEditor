import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { transcripts } from "#/modules/transcription/transcription.schema";
import type { VideoPurpose } from "#/modules/video-records/model/video-status";
import { videos } from "#/modules/video-records/video-records.schema";
import { contrastPlanSchema } from "#/modules/viral-formats/model/contrast-plan";
import { InvalidEditPlanError } from "#/modules/viral-formats/model/edit-errors";
import { splitScreenPlanSchema } from "#/modules/viral-formats/model/split-screen-plan";
import type { SplitScreenPlan } from "#/modules/viral-formats/model/split-screen-plan";
import { createFormatEdit } from "#/modules/viral-formats/server/create-format-edit.server";
import { listSessionEditFiles } from "#/modules/viral-formats/server/edit-queries.server";
import {
    EditSessionEmptyError,
    EditSessionLockedError,
    EditSessionVideoUnusableError,
    addSessionNote,
    addSessionVideo,
    createEditSession,
    queueEditSession,
    saveFormatPreference,
} from "#/modules/viral-formats/server/edit-session-commands.server";
import {
    findUserEditSession,
    listQueuedEditSessions,
    findUserEditWorkspace,
    listUserEditHistory,
    listUserEditWorkspaces,
} from "#/modules/viral-formats/server/edit-session-queries.server";
import { recoverInterruptedEdits } from "#/modules/viral-formats/server/recover-interrupted-edits.server";
import { retrySessionEdit } from "#/modules/viral-formats/server/retry-session-edit.server";
import { edits } from "#/modules/viral-formats/viral-formats.schema";

// Runs against the test database from .env.test: bun run test:integration

const CLIP_COUNTS: Record<VideoPurpose, number> = { clips: 1, format: 0 };

async function createPerson(): Promise<string> {
    const userId = randomUUID();
    await db.insert(user).values({
        id: userId,
        name: "Ana Teste",
        email: `session-${userId}@example.com`,
        emailVerified: true,
    });

    return userId;
}

async function createVideo(userId: string, purpose: VideoPurpose): Promise<string> {
    const videoId = randomUUID();
    await db.insert(videos).values({
        id: videoId,
        userId,
        title: "Bruto",
        source: "upload",
        purpose,
        requestedClipCount: CLIP_COUNTS[purpose],
        status: "done",
        sourcePath: `videos/${videoId}/source.mp4`,
        sourceBytes: 1_000,
        durationSeconds: 30,
    });
    await db.insert(transcripts).values({
        videoId,
        words: [{ text: "Olha", startSeconds: 1, endSeconds: 1.4 }],
    });

    return videoId;
}

function planFor(videoId: string, sessionId: string): SplitScreenPlan {
    return splitScreenPlanSchema.parse({
        videoId,
        sessionId,
        title: "Da fila",
        takes: [{ start: 1, end: 6 }],
        panels: [{ kind: "fullscreen", at: 0 }],
    });
}

async function createSplitScreenEdit(userId: string, plan: SplitScreenPlan): Promise<string> {
    const { editId } = await createFormatEdit(userId, { format: "split-screen", plan });
    return editId;
}

afterAll(async () => {
    await db.$client.end();
});

describe("edit sessions", () => {
    it("starts an interrupted render again on its own while keeping queued jobs", async () => {
        const userId = await createPerson();
        const videoId = await createVideo(userId, "format");
        const plan = planFor(videoId, randomUUID());
        const [interrupted] = await db
            .insert(edits)
            .values({
                userId,
                videoId,
                status: "rendering",
                format: "split-screen",
                title: plan.title,
                plan: { ...plan, sessionId: undefined },
                updatedAt: new Date(0),
            })
            .returning({ id: edits.id });

        if (interrupted === undefined) {
            throw new Error("Missing interrupted fixture");
        }

        await recoverInterruptedEdits();

        const [resumed] = await db.select().from(edits).where(eq(edits.id, interrupted.id));
        expect(resumed).toMatchObject({
            status: "queued",
            renderAttempt: 2,
            automaticResumeCount: 1,
            errorMessage: null,
        });
    });

    it("releases a render interrupted on every attempt for retry while keeping queued jobs", async () => {
        const userId = await createPerson();
        const videoId = await createVideo(userId, "format");
        const sessionId = await createEditSession(userId, "split-screen");
        const plan = planFor(videoId, sessionId);
        await addSessionVideo(userId, { sessionId, videoId });
        await queueEditSession(userId, sessionId, "");
        const [interrupted] = await db
            .insert(edits)
            .values({
                userId,
                videoId,
                sessionId,
                status: "rendering",
                format: "split-screen",
                title: plan.title,
                plan,
                renderAttempt: 3,
                automaticResumeCount: 2,
                updatedAt: new Date(0),
            })
            .returning({ id: edits.id });

        if (interrupted === undefined) {
            throw new Error("Missing interrupted fixture");
        }

        const liveEditId = await createSplitScreenEdit(
            userId,
            splitScreenPlanSchema.parse({
                ...plan,
                sessionId: undefined,
            }),
        );

        await recoverInterruptedEdits();
        const [live] = await db.select().from(edits).where(eq(edits.id, liveEditId));
        const [failed] = await db.select().from(edits).where(eq(edits.id, interrupted.id));
        expect(live?.status).toBe("queued");
        expect(failed?.status).toBe("failed");

        await expect(retrySessionEdit(userId, interrupted.id)).resolves.toBe(true);
        const [retried] = await db.select().from(edits).where(eq(edits.id, interrupted.id));
        expect(retried).toMatchObject({
            status: "queued",
            renderAttempt: 4,
            automaticResumeCount: 0,
            plan,
        });
    });

    it("still resumes on its own a render the owner retried after earlier failures", async () => {
        const userId = await createPerson();
        const videoId = await createVideo(userId, "format");
        const sessionId = await createEditSession(userId, "split-screen");
        const plan = planFor(videoId, sessionId);
        await addSessionVideo(userId, { sessionId, videoId });
        await queueEditSession(userId, sessionId, "");
        const [retriedByOwner] = await db
            .insert(edits)
            .values({
                userId,
                videoId,
                sessionId,
                status: "rendering",
                format: "split-screen",
                title: plan.title,
                plan,
                renderAttempt: 3,
                automaticResumeCount: 0,
                updatedAt: new Date(0),
            })
            .returning({ id: edits.id });

        if (retriedByOwner === undefined) {
            throw new Error("Missing retried fixture");
        }

        await recoverInterruptedEdits();

        const [resumed] = await db.select().from(edits).where(eq(edits.id, retriedByOwner.id));
        expect(resumed).toMatchObject({
            status: "queued",
            renderAttempt: 4,
            automaticResumeCount: 1,
        });
    });

    it("opens one workspace per format and keeps previous batches and adjustments", async () => {
        const userId = await createPerson();

        const first = await createEditSession(userId, "split-screen");
        expect(await createEditSession(userId, "split-screen")).toBe(first);
        await addSessionVideo(userId, {
            sessionId: first,
            videoId: await createVideo(userId, "format"),
        });
        await queueEditSession(userId, first, "Use legendas amarelas");
        await expect(
            saveFormatPreference(userId, { sessionId: first, body: "Remova as pausas longas" }),
        ).resolves.toBe(true);

        const second = await createEditSession(userId, "split-screen");
        expect(second).not.toBe(first);
        expect(await listUserEditWorkspaces(userId)).toEqual([
            { id: first, title: "Tela dividida", format: "split-screen", stage: "draft" },
        ]);
        expect(await findUserEditWorkspace(userId, first)).toMatchObject({
            id: second,
            batchTitle: "Tela dividida #2",
            workspaceId: first,
            previousBatches: [{ id: first }],
            formatNotes: [{ body: "Use legendas amarelas" }, { body: "Remova as pausas longas" }],
        });

        await addSessionVideo(userId, {
            sessionId: second,
            videoId: await createVideo(userId, "format"),
        });
        await queueEditSession(userId, second);
        expect(await listQueuedEditSessions(userId)).toContainEqual(
            expect.objectContaining({
                sessionId: second,
                adjustments: ["Use legendas amarelas", "Remova as pausas longas"],
            }),
        );
    });

    it("lists each batch with its edits apart from the edits with no batch", async () => {
        const userId = await createPerson();
        const first = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId: first, videoId });
        await queueEditSession(userId, first);
        const batchEditId = await createSplitScreenEdit(userId, planFor(videoId, first));
        const second = await createEditSession(userId, "split-screen");
        const looseVideoId = await createVideo(userId, "format");
        const looseEditId = await createSplitScreenEdit(userId, {
            ...planFor(looseVideoId, first),
            sessionId: undefined,
        });

        const history = await listUserEditHistory(userId);

        expect(history.batches).toMatchObject([
            { id: second, workspaceId: first, title: "Tela dividida #2", edits: [] },
            {
                id: first,
                workspaceId: first,
                title: "Tela dividida #1",
                videoCount: 1,
                edits: [{ id: batchEditId, videoId }],
            },
        ]);
        expect(history.looseEdits).toMatchObject([{ id: looseEditId }]);
    });

    it("shows the raw videos of each batch as covers that link to their frame", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        await db
            .update(videos)
            .set({ thumbnailPath: `videos/${videoId}/thumbnail.jpg` })
            .where(eq(videos.id, videoId));
        const pendingVideoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId });
        await addSessionVideo(userId, { sessionId, videoId: pendingVideoId });

        const history = await listUserEditHistory(userId);

        expect(history.batches).toMatchObject([
            {
                id: sessionId,
                covers: [
                    { videoId, thumbnailUrl: `/api/videos/${videoId}/thumbnail` },
                    { videoId: pendingVideoId, thumbnailUrl: null },
                ],
            },
        ]);
    });

    it("leaves another person's batches and edits out of the history", async () => {
        const userId = await createPerson();
        const strangerId = await createPerson();
        await createEditSession(strangerId, "split-screen");

        expect(await listUserEditHistory(userId)).toEqual({ batches: [], looseEdits: [] });
    });

    it("refuses a clips video and another person's video", async () => {
        const userId = await createPerson();
        const strangerId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const clipsVideo = await createVideo(userId, "clips");
        const strangerVideo = await createVideo(strangerId, "format");

        await expect(addSessionVideo(userId, { sessionId, videoId: clipsVideo })).rejects.toThrow(
            EditSessionVideoUnusableError,
        );
        await expect(
            addSessionVideo(userId, { sessionId, videoId: strangerVideo }),
        ).rejects.toThrow(EditSessionVideoUnusableError);
    });

    it("hides another person's batch", async () => {
        const userId = await createPerson();
        const strangerId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");

        expect(await findUserEditSession(strangerId, sessionId)).toBeNull();
    });

    it("needs a video before it goes to Claude, then takes no more changes", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");

        await expect(queueEditSession(userId, sessionId, "Legenda amarela")).rejects.toThrow(
            EditSessionEmptyError,
        );
        expect((await findUserEditSession(userId, sessionId))?.notes).toEqual([]);

        await addSessionVideo(userId, {
            sessionId,
            videoId: await createVideo(userId, "format"),
        });
        await queueEditSession(userId, sessionId);

        await expect(
            addSessionNote(userId, { sessionId, body: "Legenda amarela" }),
        ).rejects.toThrow(EditSessionLockedError);
    });

    it("hands Claude the queued batch with its adjustments", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId });
        await addSessionNote(userId, { sessionId, body: "Legenda amarela" });
        await queueEditSession(userId, sessionId, "Cortes no ritmo da fala");

        const queue = await listQueuedEditSessions(userId);

        expect(queue).toEqual([
            expect.objectContaining({
                sessionId,
                adjustments: ["Legenda amarela", "Cortes no ritmo da fala"],
                videos: [expect.objectContaining({ videoId, isTranscribed: true, hasEdit: false })],
            }),
        ]);
    });

    it("hands Claude each queued batch with its own videos and the adjustments up to it", async () => {
        const userId = await createPerson();
        const first = await createEditSession(userId, "split-screen");
        const firstVideoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId: first, videoId: firstVideoId });
        await queueEditSession(userId, first, "Primeira nota");
        const second = await createEditSession(userId, "split-screen");
        const secondVideoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId: second, videoId: secondVideoId });
        await queueEditSession(userId, second, "Segunda nota");
        const contrast = await createEditSession(userId, "this-or-that");
        const contrastVideoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId: contrast, videoId: contrastVideoId });
        await queueEditSession(userId, contrast, "Nota do Contraste");
        await createSplitScreenEdit(userId, planFor(firstVideoId, first));

        const queue = await listQueuedEditSessions(userId);

        expect(queue).toEqual([
            {
                sessionId: second,
                title: "Tela dividida #2",
                format: "split-screen",
                adjustments: ["Primeira nota", "Segunda nota"],
                assets: [],
                videos: [
                    {
                        videoId: secondVideoId,
                        title: "Bruto",
                        durationSeconds: 30,
                        isTranscribed: true,
                        hasEdit: false,
                    },
                ],
            },
            expect.objectContaining({
                sessionId: contrast,
                adjustments: ["Nota do Contraste"],
                videos: [expect.objectContaining({ videoId: contrastVideoId, hasEdit: false })],
            }),
        ]);
    });

    it("opens the workspace on its latest batch, or on the batch asked for", async () => {
        const userId = await createPerson();
        const first = await createEditSession(userId, "split-screen");
        await addSessionVideo(userId, {
            sessionId: first,
            videoId: await createVideo(userId, "format"),
        });
        await queueEditSession(userId, first, "Primeira nota");
        const second = await createEditSession(userId, "split-screen");
        const stranger = await createPerson();

        expect(await findUserEditWorkspace(userId, first)).toMatchObject({
            id: second,
            workspaceId: first,
            previousBatches: [{ id: first }],
        });
        expect(await findUserEditWorkspace(userId, first, first)).toMatchObject({
            id: first,
            batchTitle: "Tela dividida #1",
            workspaceId: first,
            previousBatches: [{ id: second }],
            formatNotes: [{ body: "Primeira nota" }],
        });
        expect(await findUserEditWorkspace(userId, second, first)).toBeNull();
        expect(await findUserEditWorkspace(stranger, first)).toBeNull();
    });

    it("links Claude's edit to the queued batch it came from", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId });
        await queueEditSession(userId, sessionId);

        const editId = await createSplitScreenEdit(userId, planFor(videoId, sessionId));

        const [edit] = await db.select().from(edits).where(eq(edits.id, editId));
        expect(edit?.sessionId).toBe(sessionId);
    });

    it("takes a batch out of Claude's queue once every video has an edit", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId });
        await queueEditSession(userId, sessionId);
        await createSplitScreenEdit(userId, planFor(videoId, sessionId));

        const queue = await listQueuedEditSessions(userId);

        expect(queue).toEqual([]);
    });

    it("keeps a Contraste batch on its own tool and queues one edit per video on retries", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "this-or-that");
        const videoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId });
        await queueEditSession(userId, sessionId);
        const queue = await listQueuedEditSessions(userId);
        expect(queue[0]).toMatchObject({
            sessionId,
            title: "Contraste #1",
            format: "this-or-that",
        });

        await expect(createSplitScreenEdit(userId, planFor(videoId, sessionId))).rejects.toThrow(
            "This tool does not match the batch's format.",
        );

        const plan = contrastPlanSchema.parse({
            ...planFor(videoId, sessionId),
            topic: "Ferramentas de edição",
            comparisons: [{ start: 0, end: 2, label: "Editor", verdict: "good" }],
        });
        const request = { format: "this-or-that", plan } as const;
        const [firstId, secondId] = await Promise.all([
            createFormatEdit(userId, request),
            createFormatEdit(userId, request),
        ]);

        expect([firstId?.isNewPlan, secondId?.isNewPlan]).toEqual(
            expect.arrayContaining([true, false]),
        );
        expect(firstId?.editId).toBe(secondId?.editId);
        const session = await findUserEditSession(userId, sessionId);
        expect(session?.edits).toMatchObject([
            { id: firstId?.editId, format: "this-or-that", status: "queued" },
        ]);
    });

    it("gives a video whose edit failed back to Claude for a corrected plan", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId });
        await queueEditSession(userId, sessionId);
        const failedEditId = await createSplitScreenEdit(userId, planFor(videoId, sessionId));
        await db.update(edits).set({ status: "failed" }).where(eq(edits.id, failedEditId));

        const [batch] = await listQueuedEditSessions(userId);
        const correctedEditId = await createSplitScreenEdit(userId, planFor(videoId, sessionId));

        expect(batch?.videos).toMatchObject([{ videoId, hasEdit: false }]);
        expect(correctedEditId).not.toBe(failedEditId);
    });

    it("renders a new plan for a video whose edit is done", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId });
        await queueEditSession(userId, sessionId);
        const doneEditId = await createSplitScreenEdit(userId, planFor(videoId, sessionId));
        await db
            .update(edits)
            .set({ status: "done", outputPath: `edits/${doneEditId}.mp4`, outputBytes: 1_000 })
            .where(eq(edits.id, doneEditId));

        const redo = await createFormatEdit(userId, {
            format: "split-screen",
            plan: planFor(videoId, sessionId),
        });

        expect(redo).toMatchObject({ status: "queued", isNewPlan: true });
        expect(redo.editId).not.toBe(doneEditId);
    });

    it("returns a failed revision to Claude even when an earlier render succeeded", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        const plan = planFor(videoId, sessionId);
        await addSessionVideo(userId, { sessionId, videoId });
        await queueEditSession(userId, sessionId);
        const original = await createSplitScreenEdit(userId, plan);
        await db
            .update(edits)
            .set({ status: "done", outputPath: `edits/${original}.mp4` })
            .where(eq(edits.id, original));
        const revision = await createSplitScreenEdit(userId, plan);
        await db.update(edits).set({ status: "failed" }).where(eq(edits.id, revision));

        const session = await findUserEditSession(userId, sessionId);
        expect(session?.stage).toBe("attention");
        const [batch] = await listQueuedEditSessions(userId);
        expect(batch?.videos).toMatchObject([{ videoId, hasEdit: false }]);

        await createSplitScreenEdit(userId, plan);
        expect(await listQueuedEditSessions(userId)).toEqual([]);
    });

    it("tells Claude its plan was not used while the video is still rendering", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId });
        await queueEditSession(userId, sessionId);
        const renderingEditId = await createSplitScreenEdit(userId, planFor(videoId, sessionId));
        await db.update(edits).set({ status: "rendering" }).where(eq(edits.id, renderingEditId));

        const correction = await createFormatEdit(userId, {
            format: "split-screen",
            plan: planFor(videoId, sessionId),
        });

        expect(correction).toEqual({
            editId: renderingEditId,
            status: "rendering",
            isNewPlan: false,
        });
    });

    it("refuses to send a batch whose every video failed", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const failedVideoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId: failedVideoId });
        await db.update(videos).set({ status: "failed" }).where(eq(videos.id, failedVideoId));

        await expect(queueEditSession(userId, sessionId)).rejects.toThrow(EditSessionEmptyError);
    });

    it("leaves a failed raw video out of Claude's queue", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const readyVideoId = await createVideo(userId, "format");
        const failedVideoId = await createVideo(userId, "format");
        await db.update(videos).set({ status: "failed" }).where(eq(videos.id, failedVideoId));
        await addSessionVideo(userId, { sessionId, videoId: readyVideoId });
        await addSessionVideo(userId, { sessionId, videoId: failedVideoId });
        await queueEditSession(userId, sessionId);

        const [batch] = await listQueuedEditSessions(userId);

        expect(batch?.videos.map((video) => video.videoId)).toEqual([readyVideoId]);
    });

    it("refuses an edit for a batch that was not sent yet", async () => {
        const userId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const videoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId });

        await expect(createSplitScreenEdit(userId, planFor(videoId, sessionId))).rejects.toThrow(
            InvalidEditPlanError,
        );
    });

    it("lists for the archive only the finished edits of the owner's batch", async () => {
        const userId = await createPerson();
        const otherUserId = await createPerson();
        const sessionId = await createEditSession(userId, "split-screen");
        const doneVideoId = await createVideo(userId, "format");
        const runningVideoId = await createVideo(userId, "format");
        await addSessionVideo(userId, { sessionId, videoId: doneVideoId });
        await addSessionVideo(userId, { sessionId, videoId: runningVideoId });
        await queueEditSession(userId, sessionId);
        const doneEditId = await createSplitScreenEdit(userId, planFor(doneVideoId, sessionId));
        await createSplitScreenEdit(userId, planFor(runningVideoId, sessionId));
        await db
            .update(edits)
            .set({ status: "done", outputPath: `edits/${doneEditId}/output.mp4` })
            .where(eq(edits.id, doneEditId));

        const files = await listSessionEditFiles(userId, sessionId);
        const otherPersonFiles = await listSessionEditFiles(otherUserId, sessionId);

        expect(files).toEqual([{ title: "Da fila", outputPath: `edits/${doneEditId}/output.mp4` }]);
        expect(otherPersonFiles).toEqual([]);
    });
});
