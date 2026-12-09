import { and, count, eq, exists, gte, inArray, notInArray, or, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { db } from "#/db/database.server";
import { clips } from "#/modules/clips/clips.schema";
import { transcripts } from "#/modules/transcription/transcription.schema";
import { FINISHED_VIDEO_STATUSES } from "#/modules/video-records/model/video-status";
import type { VideoStatus } from "#/modules/video-records/model/video-status";
import { videos } from "#/modules/video-records/video-records.schema";

export interface OverviewVideoRow {
    id: string;
    status: VideoStatus;
    createdAt: Date;
    firstFinishedAt: Date | null;
    durationSeconds: number | null;
    hasTranscript: boolean;
    /** Moments were picked: the video has clips of any status. */
    hasClips: boolean;
    hasReadyClip: boolean;
}

/** Whether the row's video has a clip matching the condition, read in the same statement. */
function hasClipWhere(condition: SQL | undefined): SQL<boolean> {
    const clipOfVideo = db
        .select({ found: sql`1` })
        .from(clips)
        .where(and(eq(clips.videoId, videos.id), condition));

    return sql<boolean>`${exists(clipOfVideo)}`;
}

/**
 * Finished videos created or first finished since `since`; in-progress ones stay out of the
 * numbers.
 */
export async function listFinishedVideos(
    userId: string,
    since: Date,
): Promise<Array<OverviewVideoRow>> {
    const rows = await db
        .select({
            id: videos.id,
            status: videos.status,
            createdAt: videos.createdAt,
            firstFinishedAt: videos.firstFinishedAt,
            durationSeconds: videos.durationSeconds,
            transcriptVideoId: transcripts.videoId,
            hasClips: hasClipWhere(undefined),
            hasReadyClip: hasClipWhere(eq(clips.status, "done")),
        })
        .from(videos)
        .leftJoin(transcripts, eq(transcripts.videoId, videos.id))
        .where(
            and(
                eq(videos.userId, userId),
                eq(videos.purpose, "clips"),
                inArray(videos.status, FINISHED_VIDEO_STATUSES),
                or(gte(videos.createdAt, since), gte(videos.firstFinishedAt, since)),
            ),
        );

    return rows.map(({ transcriptVideoId, ...row }) => ({
        ...row,
        hasTranscript: transcriptVideoId !== null,
    }));
}

/** Every clips video of the user and the ones still in progress, in one scan. */
export async function countVideos(userId: string): Promise<{ total: number; inProgress: number }> {
    const [row] = await db
        .select({
            total: count(),
            inProgress:
                sql<number>`count(*) filter (where ${notInArray(videos.status, FINISHED_VIDEO_STATUSES)})`.mapWith(
                    Number,
                ),
        })
        .from(videos)
        .where(and(eq(videos.userId, userId), eq(videos.purpose, "clips")));

    return { total: row?.total ?? 0, inProgress: row?.inProgress ?? 0 };
}
