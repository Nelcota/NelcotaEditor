import { runQueries } from "#/shared/server/run-queries.server";
import { attempt } from "#/shared/server/attempt.server";
import { and, asc, count, desc, eq, notInArray, or, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { db } from "#/db/database.server";
import { clips } from "#/modules/clips/clips.schema";
import {
    FINISHED_VIDEO_STATUSES,
    isOriginalPlayable,
    isVideoFinished,
    isVideoWorking,
} from "#/modules/video-records/model/video-status";
import { toYoutubeThumbnailUrl } from "#/modules/videos/model/youtube-preview";
import { toYoutubeVideoId } from "#/modules/videos/model/youtube-url";
import type { VideoFilter } from "#/modules/videos/model/video-list-filter";
import type {
    VideoCounts,
    VideoListCursor,
    VideoListInput,
    VideoListPage,
} from "#/modules/videos/model/video-list-page";
import type { VideoSort } from "#/modules/videos/model/video-sort";
import type { VideoSummary } from "#/modules/videos/model/video-views";
import { normalizeForSearchSql } from "#/modules/videos/server/normalize-for-search-sql.server";
import { videos } from "#/modules/video-records/video-records.schema";
import type { Video } from "#/modules/video-records/video-records.schema";
import { normalizeForSearch } from "#/shared/ui/normalize-for-search";
import { comparedTime, cursorTime, cursorTimeValue } from "#/shared/server/timestamp-cursor.server";

/** Only the columns a summary is built from; the list never reads paths it does not show. */
const VIDEO_SUMMARY_COLUMNS = {
    id: videos.id,
    title: videos.title,
    source: videos.source,
    status: videos.status,
    progressPercent: videos.progressPercent,
    errorMessage: videos.errorMessage,
    cancelRequested: videos.cancelRequested,
    durationSeconds: videos.durationSeconds,
    requestedClipCount: videos.requestedClipCount,
    clipLength: videos.clipLength,
    createdAt: videos.createdAt,
    processingStartedAt: videos.processingStartedAt,
    sourceUrl: videos.sourceUrl,
    sourcePath: videos.sourcePath,
    thumbnailPath: videos.thumbnailPath,
};

type VideoSummaryRow = Pick<Video, keyof typeof VIDEO_SUMMARY_COLUMNS>;

const normalizedTitle = normalizeForSearchSql(videos.title);

/** The worker's frame when there is one; for YouTube links, YouTube's own thumbnail meanwhile. */
function toThumbnailUrl(video: VideoSummaryRow): string | null {
    if (video.thumbnailPath !== null) {
        return `/api/videos/${video.id}/thumbnail`;
    }

    const sourceUrl = video.sourceUrl;

    if (sourceUrl === null) {
        return null;
    }

    const youtubeId = toYoutubeVideoId(sourceUrl);

    if (youtubeId === null) {
        return null;
    }

    return toYoutubeThumbnailUrl(youtubeId);
}

function toOriginalFileUrl(video: VideoSummaryRow): string | null {
    if (video.sourcePath === null || isOriginalPlayable(video.status) === false) {
        return null;
    }

    return `/api/videos/${video.id}/source`;
}

export function toVideoSummary(video: VideoSummaryRow, readyClipCount: number): VideoSummary {
    return {
        id: video.id,
        title: video.title,
        source: video.source,
        status: video.status,
        progressPercent: video.progressPercent,
        errorMessage: video.errorMessage,
        isCancelling: video.cancelRequested && isVideoWorking(video.status),
        durationSeconds: video.durationSeconds,
        requestedClipCount: video.requestedClipCount,
        clipLength: video.clipLength,
        readyClipCount,
        createdAt: video.createdAt.toISOString(),
        processingStartedAt: video.processingStartedAt?.toISOString() ?? null,
        sourceUrl: video.sourceUrl,
        thumbnailUrl: toThumbnailUrl(video),
        originalFileUrl: toOriginalFileUrl(video),
    };
}

const FILTER_CONDITIONS: Record<VideoFilter, () => SQL | undefined> = {
    all: () => undefined,
    processing: () => notInArray(videos.status, FINISHED_VIDEO_STATUSES),
    done: () => eq(videos.status, "done"),
    failed: () => eq(videos.status, "failed"),
    cancelled: () => eq(videos.status, "cancelled"),
};

function matchesSearch(query: string): SQL | undefined {
    const normalizedQuery = normalizeForSearch(query);

    if (normalizedQuery.length === 0) {
        return undefined;
    }

    return sql`strpos(${normalizedTitle}, ${normalizedQuery}) > 0`;
}

function comesAfterNewest(cursor: VideoListCursor): SQL | undefined {
    const createdAt = comparedTime(videos.createdAt, cursor.createdAt);

    return sql`(${createdAt}, ${videos.id}) < (${cursorTimeValue(cursor.createdAt)}, ${cursor.id})`;
}

function comesAfterOldest(cursor: VideoListCursor): SQL | undefined {
    const createdAt = comparedTime(videos.createdAt, cursor.createdAt);

    return sql`(${createdAt}, ${videos.id}) > (${cursorTimeValue(cursor.createdAt)}, ${cursor.id})`;
}

function comesAfterTitle(cursor: VideoListCursor): SQL | undefined {
    const cursorTitle = normalizeForSearchSql(sql`${cursor.title}::text`);

    return or(
        sql`${normalizedTitle} > ${cursorTitle}`,
        and(sql`${normalizedTitle} = ${cursorTitle}`, sql`${videos.id} > ${cursor.id}`),
    );
}

const COMES_AFTER: Record<VideoSort, (cursor: VideoListCursor) => SQL | undefined> = {
    newest: comesAfterNewest,
    oldest: comesAfterOldest,
    title: comesAfterTitle,
};

const ORDER_BY: Record<VideoSort, Array<SQL>> = {
    newest: [desc(videos.createdAt), desc(videos.id)],
    oldest: [asc(videos.createdAt), asc(videos.id)],
    title: [asc(normalizedTitle), asc(videos.id)],
};

function startAfter(sort: VideoSort, cursor: VideoListCursor | null): SQL | undefined {
    if (cursor === null) {
        return undefined;
    }

    return COMES_AFTER[sort](cursor);
}

/**
 * The ready clips of the video in the same row, instead of a second query. Postgres evaluates
 * the subquery after ORDER BY and LIMIT, so only the rows returned count their clips.
 */
export const readyClipCount = sql<number>`(${db
    .select({ value: count() })
    .from(clips)
    .where(and(eq(clips.videoId, videos.id), eq(clips.status, "done")))})`.mapWith(Number);

/** The columns of one of the user's videos that its summary shows; null when missing or not theirs. */
export async function findUserVideoSummaryRow(
    userId: string,
    videoId: string,
): Promise<VideoSummaryRow | null> {
    const rows = await db
        .select(VIDEO_SUMMARY_COLUMNS)
        .from(videos)
        .where(and(eq(videos.id, videoId), eq(videos.userId, userId)))
        .limit(1);

    return rows[0] ?? null;
}

/** One page of the user's videos that match the filter and the search, in the asked order. */
export async function listUserVideosPage(
    userId: string,
    input: VideoListInput,
): Promise<VideoListPage> {
    const { query, filter, sort, cursor, limit } = input;
    const matching = and(
        eq(videos.userId, userId),
        // Raw videos for a format edit live in their edit, not in the clips library.
        eq(videos.purpose, "clips"),
        FILTER_CONDITIONS[filter](),
        matchesSearch(query),
    );
    const { rows, countRows } = await runQueries({
        rows: attempt(() =>
            db
                .select({
                    ...VIDEO_SUMMARY_COLUMNS,
                    readyClipCount,
                    cursorCreatedAt: cursorTime(videos.createdAt),
                })
                .from(videos)
                .where(and(matching, startAfter(sort, cursor)))
                .orderBy(...ORDER_BY[sort])
                // One more than the page: if it comes back, there is a next page.
                .limit(limit + 1),
        ),
        countRows: attempt(() => db.select({ total: count() }).from(videos).where(matching)),
    });
    const pageRows = rows.slice(0, limit);
    const items = pageRows.map((row) => toVideoSummary(row, row.readyClipCount));
    const totalCount = countRows[0]?.total ?? 0;
    const lastRow = pageRows.at(-1);

    if (rows.length <= limit || lastRow === undefined) {
        return { items, nextCursor: null, totalCount };
    }

    const nextCursor = { id: lastRow.id, createdAt: lastRow.cursorCreatedAt, title: lastRow.title };
    return { items, nextCursor, totalCount };
}

/** How many of the user's videos each status filter holds, in one grouped query. */
export async function countUserVideos(userId: string): Promise<VideoCounts> {
    const rows = await db
        .select({ status: videos.status, total: count() })
        .from(videos)
        .where(and(eq(videos.userId, userId), eq(videos.purpose, "clips")))
        .groupBy(videos.status);
    const counts: VideoCounts = { all: 0, processing: 0, done: 0, failed: 0, cancelled: 0 };

    for (const row of rows) {
        counts.all += row.total;

        if (isVideoFinished(row.status) === false) {
            counts.processing += row.total;
        }

        if (row.status === "done" || row.status === "failed" || row.status === "cancelled") {
            counts[row.status] += row.total;
        }
    }

    return counts;
}
