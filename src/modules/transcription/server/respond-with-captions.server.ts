import { createHash } from "node:crypto";
import { HTTP_NOT_MODIFIED } from "#/shared/server/http-response";

const WEAK_TAG_PREFIX = "W/";
const ANY_TAG = "*";

function toEntityTag(webVtt: string): string {
    const digest = createHash("sha256").update(webVtt).digest("base64url");

    return `"${digest}"`;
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
export function respondWithCaptions(request: Request, webVtt: string): Response {
    const entityTag = toEntityTag(webVtt);
    const headers = new Headers({
        "Cache-Control": "private, no-cache",
        ETag: entityTag,
        "X-Content-Type-Options": "nosniff",
    });

    if (hasMatchingTag(request, entityTag) === true) {
        return new Response(null, { status: HTTP_NOT_MODIFIED, headers });
    }

    headers.set("Content-Type", "text/vtt; charset=utf-8");

    return new Response(webVtt, { headers });
}
