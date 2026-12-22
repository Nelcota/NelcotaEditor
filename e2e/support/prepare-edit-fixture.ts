import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "#/db/database.server";
import { editorMilestones } from "#/modules/auth/auth.schema";
import { EDITOR_MILESTONES } from "#/modules/auth/model/editor-milestone";
import { transcripts } from "#/modules/transcription/transcription.schema";
import { videos } from "#/modules/video-records/video-records.schema";
import { runEditRender } from "#/modules/viral-formats/server/run-edit-render.server";
import { edits, editSessionVideos } from "#/modules/viral-formats/viral-formats.schema";
import { assertTestDatabase } from "../../scripts/test-environment";

async function finishTranscription(sessionId: string): Promise<void> {
    await db.transaction(async (transaction) => {
        const [entry] = await transaction
            .select({ videoId: editSessionVideos.videoId })
            .from(editSessionVideos)
            .where(eq(editSessionVideos.sessionId, sessionId))
            .limit(1);
        if (entry === undefined) {
            throw new Error("The uploaded video is missing from the batch");
        }

        const videoId = entry.videoId;
        const updated = await transaction
            .update(videos)
            .set({ status: "done", durationSeconds: 10 })
            .where(and(eq(videos.id, videoId), eq(videos.purpose, "format")))
            .returning({ id: videos.id });

        if (updated.length !== 1) {
            throw new Error("The uploaded format video was not found");
        }

        await transaction.insert(transcripts).values({
            videoId,
            language: "pt",
            words: [{ text: "Exemplo", startSeconds: 0, endSeconds: 0.5 }],
        });
    });
}

async function renderWithMissingSource(editId: string): Promise<void> {
    const [source] = await db
        .select({ videoId: edits.videoId, sourcePath: videos.sourcePath })
        .from(edits)
        .innerJoin(videos, eq(edits.videoId, videos.id))
        .where(eq(edits.id, editId));

    if (source === undefined || source.sourcePath === null) {
        throw new Error("The edit fixture needs an uploaded source");
    }

    await db.update(videos).set({ sourcePath: null }).where(eq(videos.id, source.videoId));
    try {
        await runRenderAttempt(editId, 1, "failed");
    } finally {
        await db
            .update(videos)
            .set({ sourcePath: source.sourcePath })
            .where(eq(videos.id, source.videoId));
    }
}

async function runRenderAttempt(
    editId: string,
    attempt: number,
    expectedStatus: "failed" | "done",
): Promise<void> {
    await runEditRender({ editId, attempt });
    const [edit] = await db
        .select({ status: edits.status, errorMessage: edits.errorMessage })
        .from(edits)
        .where(eq(edits.id, editId));

    if (edit?.status !== expectedStatus) {
        throw new Error(
            `Edit attempt ${attempt} expected ${expectedStatus}; got ${edit?.status ?? "missing"}: ${edit?.errorMessage ?? ""}`,
        );
    }
}

async function verifyMilestones(editId: string): Promise<void> {
    const [edit] = await db
        .select({ userId: edits.userId, attempt: edits.renderAttempt })
        .from(edits)
        .where(eq(edits.id, editId));

    if (edit === undefined || edit.attempt !== 2) {
        throw new Error("Retry must render the same edit on its second attempt");
    }

    const milestones = await db
        .select()
        .from(editorMilestones)
        .where(eq(editorMilestones.userId, edit.userId));
    const ready = milestones.find((entry) => entry.milestone === "first_ready");

    if (
        EDITOR_MILESTONES.every((milestone) =>
            milestones.some((entry) => entry.milestone === milestone),
        ) === false ||
        ready === undefined
    ) {
        throw new Error(
            `Missing editor milestones: ${milestones.map((entry) => entry.milestone).join(", ")}`,
        );
    }

    if (
        ready.handoffWaitMs === null ||
        ready.queueWaitMs === null ||
        ready.renderDurationMs === null
    ) {
        throw new Error("The first render is missing one of its phase timings");
    }
}

const tasks = {
    "finish-transcription": finishTranscription,
    "fail-render": renderWithMissingSource,
    "retry-render": async (editId: string): Promise<void> => runRenderAttempt(editId, 2, "done"),
    "verify-milestones": verifyMilestones,
};

const task = z
    .enum(["finish-transcription", "fail-render", "retry-render", "verify-milestones"])
    .parse(process.argv[2]);
const id = z.uuid().parse(process.argv[3]);
assertTestDatabase();
try {
    await tasks[task](id);
} finally {
    await db.$client.end();
}
