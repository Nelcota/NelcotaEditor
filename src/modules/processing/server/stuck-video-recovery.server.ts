import { asc, inArray } from "drizzle-orm";
import { db } from "#/db/database.server";
import { countFailedRunJobs } from "#/modules/processing/server/count-failed-run-jobs.server";
import {
    MAX_VIDEOS_PER_RECOVERY,
    findVideosWithoutJob,
} from "#/modules/processing/server/find-videos-without-job.server";
import type { VideoWithoutJob } from "#/modules/processing/server/find-videos-without-job.server";
import { finishStoppedVideo } from "#/modules/processing/server/finish-stopped-video.server";
import { runWithVideoProcessingLock } from "#/modules/processing/server/video-processing-lock.server";
import { enqueueVideoProcessing } from "#/modules/processing/server/video-processing-queue.server";
import { WORKING_VIDEO_STATUSES } from "#/modules/video-records/model/video-status";
import type { VideoStatus } from "#/modules/video-records/model/video-status";
import { toVideoRun } from "#/modules/video-records/server/video-progress.server";
import { videos } from "#/modules/video-records/video-records.schema";
import { getJobQueue } from "#/shared/server/job-queue.server";
import { logger } from "#/shared/server/logger.server";

const STUCK_VIDEO_RECOVERY_QUEUE = "recover-stuck-videos";
const EVERY_FIVE_MINUTES = "*/5 * * * *";

// "queued" too: a job can die before the first stage update. A video another replica is still
// processing gets at most one extra queued job (stately queue), which its processing lock or its
// finished status turns into a no-op.
const RESUMABLE_ON_START_STATUSES: Array<VideoStatus> = ["queued", ...WORKING_VIDEO_STATUSES];

// A video that kills the worker (out of memory, a native crash) would otherwise be queued again
// after every crash, taking the worker down for everyone each time.
const MAX_FAILED_JOBS_PER_RUN = 3;
const UNPROCESSABLE_VIDEO_MESSAGE =
    "Não foi possível processar este vídeo. Tente com outro arquivo ou link.";

async function failUnprocessableVideo(
    video: VideoWithoutJob,
    failedJobCount: number,
): Promise<void> {
    const videoId = video.id;

    await finishStoppedVideo(toVideoRun(video), UNPROCESSABLE_VIDEO_MESSAGE);
    logger.warn({ videoId, failedJobCount }, "Video failed after its jobs kept dying");
}

/** Queued again with its owner as the group, so one person's videos still run one at a time. */
async function resumeStuckVideo(video: VideoWithoutJob): Promise<void> {
    const { id: videoId, userId, processingStartedAt } = video;

    if (video.cancelRequested === true) {
        await finishStoppedVideo(toVideoRun(video), null);
        return;
    }

    const failedJobCount = await countFailedRunJobs(toVideoRun(video));

    if (failedJobCount >= MAX_FAILED_JOBS_PER_RUN) {
        await failUnprocessableVideo(video, failedJobCount);
        return;
    }

    await enqueueVideoProcessing({ videoId, userId, processingStartedAt }, null);
}

/** Cancels, fails or queues again each video whose job died; one at a time, the list is capped. */
export async function resumeStuckVideos(stuckVideos: Array<VideoWithoutJob>): Promise<void> {
    for (const video of stuckVideos) {
        await runWithVideoProcessingLock(video.id, () => resumeStuckVideo(video));
    }
}

/**
 * The unfinished videos a start resumes, oldest first. Capped like the periodic recovery, so a
 * start after a long outage does not hold the worker's boot on thousands of videos; the periodic
 * recovery picks up the rest, since they still have no job.
 */
export async function findInterruptedVideos(): Promise<Array<VideoWithoutJob>> {
    return await db
        .select({
            id: videos.id,
            userId: videos.userId,
            cancelRequested: videos.cancelRequested,
            processingStartedAt: videos.processingStartedAt,
        })
        .from(videos)
        .where(inArray(videos.status, RESUMABLE_ON_START_STATUSES))
        .orderBy(asc(videos.updatedAt))
        .limit(MAX_VIDEOS_PER_RECOVERY);
}

/**
 * Videos left half-done by a previous worker (restart, crash) are queued again at once, unless the
 * user had asked to cancel them. The periodic recovery would find them too, only later.
 */
export async function requeueInterruptedVideos(): Promise<void> {
    const interrupted = await findInterruptedVideos();

    await resumeStuckVideos(interrupted);

    if (interrupted.length > 0) {
        logger.info({ videoCount: interrupted.length }, "Interrupted videos requeued");
    }
}

async function findAndRequeueStuckVideos(): Promise<void> {
    const stuckVideos = await findVideosWithoutJob();
    await resumeStuckVideos(stuckVideos);

    if (stuckVideos.length > 0) {
        logger.warn({ videoCount: stuckVideos.length }, "Stuck videos requeued");
    }
}

/**
 * Handled here, since pg-boss records a failed handler only on the job and logs nothing. The next
 * scheduled run tries again.
 */
async function recoverStuckVideos(): Promise<void> {
    try {
        await findAndRequeueStuckVideos();
    } catch (error) {
        logger.error({ error }, "Could not recover stuck videos");
    }
}

/**
 * Every few minutes, queues again the unfinished videos whose job died while the worker kept
 * running: a stop that could not be recorded, a heartbeat that failed the job, a lock another run
 * held. The schedule lives in the database, so replicas share one; any of them may take each run.
 */
export async function startStuckVideoRecovery(): Promise<void> {
    const jobQueue = await getJobQueue();

    await jobQueue.createQueue(STUCK_VIDEO_RECOVERY_QUEUE, { policy: "singleton", retryLimit: 0 });
    await jobQueue.schedule(STUCK_VIDEO_RECOVERY_QUEUE, EVERY_FIVE_MINUTES);
    await jobQueue.work(STUCK_VIDEO_RECOVERY_QUEUE, recoverStuckVideos);
}
