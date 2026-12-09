import { HTTP_NOT_FOUND, HTTP_NOT_MODIFIED } from "#/shared/server/http-response";

const WEAK_TAG_PREFIX = "W/";
const ANY_TAG = "*";
// Moves when buildWebVtt changes what it writes, so a deploy never answers 304 to old captions.
const CAPTIONS_FORMAT_VERSION = "v1";

export interface TranscriptVersion {
    createdAt: Date;
    /** Postgres's row version (xmin): it changes whenever the transcript row is written again. */
    rowVersion: string;
}

export interface CaptionsSource {
    version: TranscriptVersion;
    /** Called only when the browser's copy is stale; null when the transcript is unusable. */
    loadWebVtt: () => Promise<string | null>;
}

/** Built from the row's version, so revalidating never loads or hashes the words. */
export function toCaptionsEntityTag(version: TranscriptVersion): string {
    return `"${CAPTIONS_FORMAT_VERSION}-${version.createdAt.getTime()}-${version.rowVersion}"`;
}

/** If-None-Match compares weakly: a W/ tag of the same value matches too. */
function hasMatchingTag(request: Request, entityTag: string): boolean {
    const ifNoneMatch = request.headers.get("if-none-match");

    if (ifNoneMatch === null) {
        return false;
    }

    return ifNoneMatch.split(",").some((candidate) => {
        const tag = candidate.trim().replace(WEAK_TAG_PREFIX, "");

        return tag === entityTag || tag === ANY_TAG;
    });
}

/**
 * The transcript can be generated again (a video transcribed anew), so the browser revalidates
 * every time instead of keeping old captions for a day; an unchanged transcript costs a 304.
 */
export async function respondWithCaptions(
    request: Request,
    source: CaptionsSource,
): Promise<Response> {
    const entityTag = toCaptionsEntityTag(source.version);
    const headers = new Headers({
        "Cache-Control": "private, no-cache",
        ETag: entityTag,
        "X-Content-Type-Options": "nosniff",
    });

    if (hasMatchingTag(request, entityTag) === true) {
        return new Response(null, { status: HTTP_NOT_MODIFIED, headers });
    }

    const webVtt = await source.loadWebVtt();

    if (webVtt === null) {
        return new Response(null, { status: HTTP_NOT_FOUND });
    }

    headers.set("Content-Type", "text/vtt; charset=utf-8");

    return new Response(webVtt, { headers });
}
