import { sql } from "drizzle-orm";
import type { AnyColumn, SQL } from "drizzle-orm";

// Date#toISOString always writes milliseconds; cursorTime always writes microseconds.
const MILLISECOND_CURSOR_PATTERN = /\.\d{3}Z$/;

/**
 * A timestamp column as an ISO string with all six digits Postgres keeps. JavaScript dates stop at
 * milliseconds, so a cursor built from one would not point at the exact row it came from.
 */
export function cursorTime(column: AnyColumn): SQL<string> {
    return sql<string>`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
}

/** The cursor's time as Postgres reads it, microseconds included. */
export function cursorTimeValue(cursorIsoTime: string): SQL {
    return sql`${cursorIsoTime}::timestamptz`;
}

/**
 * What a cursor's time is compared with: the raw column, which the indexes serve. Cursors handed
 * out before microsecond cursors carry a millisecond time from pages ordered on the truncated
 * column, so they are compared with that truncated value and resume where those pages stopped.
 */
export function comparedTime(column: AnyColumn, cursorIsoTime: string): SQL {
    if (MILLISECOND_CURSOR_PATTERN.test(cursorIsoTime) === true) {
        return sql`date_trunc('milliseconds', ${column})`;
    }

    return sql`${column}`;
}
