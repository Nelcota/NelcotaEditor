import { runQueries } from "#/shared/server/run-queries.server";
import { attempt } from "#/shared/server/attempt.server";
import { count, eq, sql, sum } from "drizzle-orm";
import type { SQL, SQLWrapper } from "drizzle-orm";
import type { SubqueryWithSelection } from "drizzle-orm/pg-core";
import { db } from "#/db/database.server";
import { clips } from "#/modules/clips/clips.schema";
import type { StorageUsage, UsageSummary } from "#/modules/videos/model/video-views";
import { summarizePendingUploads } from "#/modules/videos/server/pending-uploads.server";
import { videos } from "#/modules/video-records/video-records.schema";
import { edits } from "#/modules/viral-formats/viral-formats.schema";
import { BYTES_PER_GIBIBYTE, getEnvironment } from "#/shared/server/env.server";
import { startOfBusinessMonth } from "#/shared/server/business-time-zone";

/** The database or the open transaction that holds the user's start lock. */
type QueryExecutor = Pick<typeof db, "select">;

interface VideoCounts {
    total: number;
    ready: number;
    seconds: number;
}

interface ClipCounts {
    selected: number;
    ready: number;
    readyThisMonth: number;
}

/** One table's stored bytes and how many of its files still wait to be measured. */
type StoredBytesTotals<Alias extends string> = SubqueryWithSelection<
    { bytes: SQL.Aliased<string | null>; unmeasured: SQL.Aliased<number> },
    Alias
>;

type EditBytesTotals = SubqueryWithSelection<{ bytes: SQL.Aliased<string | null> }, "edit_totals">;

/** "This month" on the users' calendar (São Paulo), not the server process' time zone. */
function startOfCurrentMonth(): Date {
    return startOfBusinessMonth(new Date());
}

/** SUM over no rows is null (zero); anything non-numeric is a broken query, not zero. */
function toSumNumber(sumText: string | null | undefined): number {
    if (sumText === null || sumText === undefined) {
        return 0;
    }

    const total = Number(sumText);

    if (Number.isFinite(total) === false) {
        throw new TypeError(`Expected a numeric sum, got "${sumText.slice(0, 40)}"`);
    }

    return total;
}

/** count(*) comes back as text from Postgres; every count here is a plain number. */
function countWhere(condition: SQLWrapper): SQL<number> {
    return sql<number>`count(*) filter (where ${condition})`.mapWith(Number);
}

async function countVideos(userId: string): Promise<VideoCounts> {
    const isReady = eq(videos.status, "done");
    const [row] = await db
        .select({
            total: count(),
            ready: countWhere(isReady),
            seconds: sql<string | null>`sum(${videos.durationSeconds}) filter (where ${isReady})`,
        })
        .from(videos)
        .where(eq(videos.userId, userId));

    return {
        total: row?.total ?? 0,
        ready: row?.ready ?? 0,
        seconds: toSumNumber(row?.seconds),
    };
}

async function countClips(userId: string): Promise<ClipCounts> {
    const isReady = eq(clips.status, "done");
    const [row] = await db
        .select({
            selected: count(),
            ready: countWhere(isReady),
            readyThisMonth: countWhere(
                sql`${isReady} and ${clips.createdAt} >= ${startOfCurrentMonth()}`,
            ),
        })
        .from(clips)
        .innerJoin(videos, eq(videos.id, clips.videoId))
        .where(eq(videos.userId, userId));

    return {
        selected: row?.selected ?? 0,
        ready: row?.ready ?? 0,
        readyThisMonth: row?.readyThisMonth ?? 0,
    };
}

export function getStorageQuotaBytes(): number {
    const environment = getEnvironment();

    return Math.floor(environment.STORAGE_QUOTA_GIGABYTES * BYTES_PER_GIBIBYTE);
}

function sourceTotalsOf(userId: string): StoredBytesTotals<"source_totals"> {
    return db
        .select({
            bytes: sum(videos.sourceBytes).as("source_bytes"),
            unmeasured: countWhere(
                sql`${videos.sourceBytes} is null and (${videos.sourcePath} is not null or ${videos.thumbnailPath} is not null)`,
            ).as("unmeasured_sources"),
        })
        .from(videos)
        .where(eq(videos.userId, userId))
        .as("source_totals");
}

function clipTotalsOf(userId: string): StoredBytesTotals<"clip_totals"> {
    return db
        .select({
            bytes: sum(clips.outputBytes).as("clip_bytes"),
            unmeasured: countWhere(
                sql`${clips.outputBytes} is null and (${clips.outputPath} is not null or ${clips.posterPath} is not null)`,
            ).as("unmeasured_clips"),
        })
        .from(clips)
        .innerJoin(videos, eq(videos.id, clips.videoId))
        .where(eq(videos.userId, userId))
        .as("clip_totals");
}

function editTotalsOf(userId: string): EditBytesTotals {
    return db
        .select({ bytes: sum(edits.outputBytes).as("edit_bytes") })
        .from(edits)
        .where(eq(edits.userId, userId))
        .as("edit_totals");
}

/** A size some file still waits to be measured for is unknown, not zero. */
function toMeasuredBytes(bytes: string | null, unmeasured: number): number | null {
    if (unmeasured > 0) {
        return null;
    }

    return toSumNumber(bytes);
}

/**
 * An incomplete size makes the total unknown. A video that has not stored any file need not
 * wait for the backfill. One statement, so a quota check inside a transaction reads the three
 * totals from the same snapshot in one round trip.
 */
export async function measureUserStorage(
    userId: string,
    executor: QueryExecutor,
): Promise<Omit<StorageUsage, "reservedBytes">> {
    const sourceTotals = sourceTotalsOf(userId);
    const clipTotals = clipTotalsOf(userId);
    const editTotals = editTotalsOf(userId);
    // Each total aggregates without GROUP BY, so each is exactly one row.
    const [totals] = await executor
        .select({
            sourceBytes: sql<string | null>`${sourceTotals.bytes}`,
            unmeasuredSources: sql<number>`${sourceTotals.unmeasured}`.mapWith(Number),
            clipBytes: sql<string | null>`${clipTotals.bytes}`,
            unmeasuredClips: sql<number>`${clipTotals.unmeasured}`.mapWith(Number),
            editBytes: sql<string | null>`${editTotals.bytes}`,
        })
        .from(sourceTotals)
        .crossJoin(clipTotals)
        .crossJoin(editTotals);

    if (totals === undefined) {
        throw new Error("Storage totals returned no row");
    }

    const sourceBytes = toMeasuredBytes(totals.sourceBytes, totals.unmeasuredSources);
    const clipBytes = toMeasuredBytes(totals.clipBytes, totals.unmeasuredClips);

    if (sourceBytes === null || clipBytes === null) {
        return { totalBytes: null, clipBytes, sourceBytes };
    }

    const totalBytes = sourceBytes + clipBytes + toSumNumber(totals.editBytes);
    return { totalBytes, clipBytes, sourceBytes };
}

/** What the files take plus what uploads hold, the same space the quota check counts. */
async function measureStorageWithReservations(userId: string): Promise<StorageUsage> {
    const { stored, pendingUploads } = await runQueries({
        stored: attempt(() => measureUserStorage(userId, db)),
        pendingUploads: attempt(() => summarizePendingUploads(userId, db, null)),
    });
    const reservedBytes = pendingUploads.bytes;

    const totalBytes = stored.totalBytes;

    if (totalBytes === null) {
        return { ...stored, reservedBytes };
    }

    return { ...stored, reservedBytes, totalBytes: totalBytes + reservedBytes };
}

/** The queries do not depend on each other, so they all run at once. */
export async function summarizeUsage(userId: string): Promise<UsageSummary> {
    const { videoCounts, clipCounts, storage } = await runQueries({
        videoCounts: attempt(() => countVideos(userId)),
        clipCounts: attempt(() => countClips(userId)),
        storage: attempt(() => measureStorageWithReservations(userId)),
    });

    return {
        videoCount: videoCounts.total,
        readyVideoCount: videoCounts.ready,
        processedSeconds: videoCounts.seconds,
        selectedClipCount: clipCounts.selected,
        readyClipCount: clipCounts.ready,
        clipsThisMonth: clipCounts.readyThisMonth,
        storage,
        storageQuotaBytes: getStorageQuotaBytes(),
    };
}
