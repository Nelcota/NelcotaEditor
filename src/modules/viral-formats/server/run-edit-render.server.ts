import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "#/db/database.server";
import { storeProcessedVideoFile } from "#/modules/processing/server/store-processed-video-file.server";
import { runVideoStorageTransaction } from "#/modules/processing/server/video-storage-transaction.server";
import { UserFacingError } from "#/shared/server/user-facing-error";
import { recordEditorMilestone } from "#/modules/auth/server/record-editor-milestone.server";
import type { EditTimings } from "#/modules/auth/model/editor-milestone";
import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { contrastPlanSchema } from "#/modules/viral-formats/model/contrast-plan";
import { dynamicCaptionsPlanSchema } from "#/modules/viral-formats/model/dynamic-captions-plan";
import {
    InvalidEditJobError,
    MissingEditSourceError,
} from "#/modules/viral-formats/model/edit-errors";
import { findTranscriptWords } from "#/modules/transcription/server/find-transcript-words.server";
import { videos } from "#/modules/video-records/video-records.schema";
import { gamifiedPlanSchema } from "#/modules/viral-formats/model/gamified-plan";
import { hackingPlanSchema } from "#/modules/viral-formats/model/hacking-plan";
import { rankingPlanSchema } from "#/modules/viral-formats/model/ranking-plan";
import {
    listSplitScreenSourceIds,
    splitScreenPlanSchema,
} from "#/modules/viral-formats/model/split-screen-plan";
import {
    RENDER_EDIT_QUEUE,
    RENDER_EDIT_WORK_OPTIONS,
    ensureRenderEditQueue,
    renderEditJobSchema,
} from "#/modules/viral-formats/server/edit-render-queue.server";
import { renderContrast } from "#/modules/viral-formats/server/render-contrast.server";
import { renderDynamicCaptions } from "#/modules/viral-formats/server/render-dynamic-captions.server";
import {
    loadVisualInputs,
    renderEditVisuals,
} from "#/modules/viral-formats/server/render-edit-visuals.server";
import { renderGamified } from "#/modules/viral-formats/server/render-gamified.server";
import { renderHacking } from "#/modules/viral-formats/server/render-hacking.server";
import { renderRanking } from "#/modules/viral-formats/server/render-ranking.server";
import { renderSplitScreen } from "#/modules/viral-formats/server/render-split-screen.server";
import { renderYap } from "#/modules/viral-formats/server/render-yap.server";
import type { Edit } from "#/modules/viral-formats/viral-formats.schema";
import { edits, editSessions } from "#/modules/viral-formats/viral-formats.schema";
import { assertStorageRoomLeft } from "#/modules/viral-formats/server/assert-storage-room-left.server";
import { resolveEditWorkspace } from "#/modules/viral-formats/server/edit-workspace.server";
import { runParallelDownloads } from "#/modules/viral-formats/server/run-parallel-downloads.server";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { logger, withLogContext } from "#/shared/server/logger.server";

/** The person reads this; what went wrong goes to the log. */
const RENDER_FAILED_MESSAGE = "Não foi possível montar o vídeo.";
const STANDALONE_RENDER_FAILED_MESSAGE = `${RENDER_FAILED_MESSAGE} Peça ao seu editor para tentar de novo.`;
const RENDER_TIMEOUT_MS = 2 * 60 * 60 * 1000;

/** Takes the edit only while it waits, so a second delivery of the job renders nothing twice. */
async function claimEdit(editId: string, renderAttempt: number): Promise<Edit | null> {
    const rows = await db
        .update(edits)
        .set({ status: "rendering", errorMessage: null, renderStartedAt: sql`now()` })
        .where(
            and(
                eq(edits.id, editId),
                eq(edits.status, "queued"),
                eq(edits.renderAttempt, renderAttempt),
            ),
        )
        .returning();

    return rows[0] ?? null;
}

/** Every video the plan reads, downloaded into the work folder when storage is remote. */
async function prepareLocalVideos(
    userId: string,
    videoIds: Array<string>,
    context: { directory: string; signal: AbortSignal },
): Promise<Map<string, string>> {
    const { directory, signal } = context;
    const rows = await db
        .select({ id: videos.id, sourcePath: videos.sourcePath })
        .from(videos)
        .where(and(eq(videos.userId, userId), inArray(videos.id, videoIds)));
    const storage = getFileStorage();
    const localPaths = new Map<string, string>();
    const sources = rows.map(({ id, sourcePath }) => {
        if (sourcePath === null) {
            throw new MissingEditSourceError(id);
        }

        return { id, sourcePath };
    });

    // A folder per video: every source is stored as "source.<ext>", and R2 downloads keep the name.
    await runParallelDownloads(sources, signal, async ({ id, sourcePath }, downloadSignal) => {
        const videoDirectory = path.join(directory, id);
        await mkdir(videoDirectory, { recursive: true });
        const localPath = await storage.getLocalFile(sourcePath, videoDirectory, {
            signal: downloadSignal,
        });
        localPaths.set(id, localPath);
    });

    return localPaths;
}

async function renderEdit(edit: Edit, workDirectory: string, signal: AbortSignal): Promise<string> {
    const { userId, videoId, format } = edit;

    if (format === "split-screen") {
        const plan = splitScreenPlanSchema.parse(edit.plan);
        const localPaths = await prepareLocalVideos(
            userId,
            [videoId, ...listSplitScreenSourceIds(plan)],
            { directory: workDirectory, signal },
        );
        const rawVideoPath = requireLocalVideo(localPaths, videoId);
        const words = await requireTranscript(videoId);
        const assetPanels = plan.panels.filter((panel) => panel.kind === "asset");
        const panelInputs = await loadVisualInputs(edit, assetPanels, { workDirectory, signal });

        return await renderSplitScreen({
            panelInputs,
            plan,
            words,
            rawVideoPath,
            examplePaths: localPaths,
            workDirectory,
            signal,
        });
    }

    const localPaths = await prepareLocalVideos(userId, [videoId], {
        directory: workDirectory,
        signal,
    });
    const rawVideoPath = requireLocalVideo(localPaths, videoId);

    if (format === "this-or-that") {
        const plan = contrastPlanSchema.parse(edit.plan);

        return await renderContrast({ plan, rawVideoPath, workDirectory, signal });
    }

    const words = await requireTranscript(videoId);
    const input = { words, rawVideoPath, workDirectory, signal };

    if (format === "generic") {
        const plan = gamifiedPlanSchema.parse(edit.plan);

        return await renderGamified({ ...input, plan });
    }

    if (format === "yap") {
        const plan = gamifiedPlanSchema.parse(edit.plan);

        return await renderYap({ ...input, plan });
    }

    if (format === "hacking") {
        const plan = hackingPlanSchema.parse(edit.plan);

        return await renderHacking({ ...input, plan });
    }

    if (format === "ranking") {
        const plan = rankingPlanSchema.parse(edit.plan);

        return await renderRanking({ ...input, plan });
    }

    const plan = dynamicCaptionsPlanSchema.parse(edit.plan);
    return await renderDynamicCaptions({ ...input, plan });
}

async function requireTranscript(videoId: string): Promise<ReadonlyArray<TranscriptWord>> {
    const words = await findTranscriptWords(videoId);

    if (words === null) {
        throw new MissingEditSourceError(videoId);
    }

    return words;
}

function requireLocalVideo(localPaths: ReadonlyMap<string, string>, videoId: string): string {
    const localPath = localPaths.get(videoId);

    if (localPath === undefined) {
        throw new MissingEditSourceError(videoId);
    }

    return localPath;
}

async function renderAndStore(
    edit: Edit,
    workDirectory: string,
    signal: AbortSignal,
): Promise<void> {
    const outputPath = await renderEdit(edit, workDirectory, signal);
    const finalPath = await renderEditVisuals(edit, { outputPath, workDirectory, signal });
    // Each attempt owns its object, even if an older job finishes after recovery.
    const key = `videos/${edit.videoId}/edits/${edit.id}-${edit.renderAttempt}.mp4`;
    await storeProcessedVideoFile({ key, localPath: finalPath, signal }, async (bytes) => {
        await recordEditOutput(edit, { key, bytes }, signal);
    });
}

async function recordEditOutput(
    edit: Edit,
    output: { key: string; bytes: number },
    signal: AbortSignal,
): Promise<void> {
    const finishedAt = new Date();
    const timings = await readEditTimings(edit, finishedAt);
    const { key, bytes } = output;

    await runVideoStorageTransaction(
        { userId: edit.userId, byteDelta: bytes },
        async (transaction) => {
            signal.throwIfAborted();

            const saved = await transaction
                .update(edits)
                .set({ status: "done", outputPath: key, outputBytes: bytes })
                .where(
                    and(
                        eq(edits.id, edit.id),
                        eq(edits.renderAttempt, edit.renderAttempt),
                        eq(edits.status, "rendering"),
                    ),
                )
                .returning({ id: edits.id });

            if (saved.length === 0) {
                throw new Error("Edit is no longer waiting for this render attempt");
            }

            await recordEditorMilestone(
                { userId: edit.userId, milestone: "first_ready", occurredAt: finishedAt, timings },
                transaction,
            );
        },
    );
}

function elapsedMs(start: Date | null, end: Date | null): number | null {
    if (start === null || end === null || end < start) {
        return null;
    }

    return end.getTime() - start.getTime();
}

async function readHandoffWait(sessionId: string): Promise<number | null> {
    const [session] = await db
        .select({
            preparedAt: editSessions.requestPreparedAt,
            receivedAt: editSessions.claudeReceivedAt,
        })
        .from(editSessions)
        .where(eq(editSessions.id, sessionId));
    return elapsedMs(session?.preparedAt ?? null, session?.receivedAt ?? null);
}

async function readEditTimings(edit: Edit, finishedAt: Date): Promise<EditTimings> {
    let handoffWaitMs: number | null = null;

    if (edit.sessionId !== null) {
        handoffWaitMs = await readHandoffWait(edit.sessionId);
    }

    return {
        handoffWaitMs,
        queueWaitMs: elapsedMs(edit.renderQueuedAt, edit.renderStartedAt),
        renderDurationMs: elapsedMs(edit.renderStartedAt, finishedAt),
    };
}

async function runClaimedEdit(edit: Edit, jobSignal: AbortSignal): Promise<void> {
    const workDirectory = resolveEditWorkspace(edit.id, edit.renderAttempt);
    const startedAt = performance.now();
    const render = Effect.gen(function* () {
        yield* attempt(() => assertStorageRoomLeft(edit.userId));
        yield* attempt(() => mkdir(workDirectory, { recursive: true }));
        const signal = AbortSignal.any([jobSignal, AbortSignal.timeout(RENDER_TIMEOUT_MS)]);
        yield* attempt(() => renderAndStore(edit, workDirectory, signal));
        logger.info({ durationMs: Math.round(performance.now() - startedAt) }, "Edit rendered");
    });

    await Effect.runPromise(
        render.pipe(
            Effect.catch((error) => {
                // A worker shutdown leaves this attempt available for recovery.
                if (jobSignal.aborted === true) {
                    logger.warn({ error }, "Edit render interrupted");
                    return Effect.void;
                }

                logger.error({ error }, "Edit render failed");
                return attempt(() => recordRenderFailure(edit, error));
            }),
            Effect.onExit(() => attempt(() => rm(workDirectory, { recursive: true, force: true }))),
        ),
    );
}

async function recordRenderFailure(edit: Edit, error: unknown): Promise<void> {
    let errorMessage = RENDER_FAILED_MESSAGE;

    if (edit.sessionId === null) {
        errorMessage = STANDALONE_RENDER_FAILED_MESSAGE;
    }

    if (error instanceof UserFacingError) {
        errorMessage = error.message;
    }

    await db
        .update(edits)
        .set({ status: "failed", errorMessage })
        .where(
            and(
                eq(edits.id, edit.id),
                eq(edits.renderAttempt, edit.renderAttempt),
                eq(edits.status, "rendering"),
            ),
        );
}

/** One render job: a failure is recorded on the edit, so the job itself completes. */
export async function runEditRender(
    payload: unknown,
    signal = new AbortController().signal,
): Promise<void> {
    const result = renderEditJobSchema.safeParse(payload);

    if (result.success === false) {
        throw new InvalidEditJobError(RENDER_EDIT_QUEUE);
    }

    const editId = result.data.editId;
    await withLogContext({ editId }, async () => {
        const edit = await claimEdit(editId, result.data.attempt);

        if (edit === null) {
            logger.warn("Edit render skipped: the edit is not waiting");
            return;
        }

        await runClaimedEdit(edit, signal);
    });
}

/** Runs in the worker, which has ffmpeg and the work folder. */
export async function startEditRenderWorker(): Promise<void> {
    await ensureRenderEditQueue();
    const jobQueue = await getJobQueue();

    await jobQueue.work(RENDER_EDIT_QUEUE, RENDER_EDIT_WORK_OPTIONS, async (jobs) => {
        for (const job of jobs) {
            await runEditRender(job.data, job.signal);
        }
    });
}
