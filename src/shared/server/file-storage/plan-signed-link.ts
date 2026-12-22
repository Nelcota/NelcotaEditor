const MILLISECONDS_PER_SECOND = 1_000;
// SigV4 refuses presigned links valid for longer than seven days.
const MAX_PRESIGNED_SECONDS = 7 * 24 * 60 * 60;
const MAX_DATE_MILLISECONDS = 8_640_000_000_000_000;
const NO_CACHE = "private, no-store";

export interface SignedLinkRequest {
    nowMilliseconds: number;
    lifetimeSeconds: number;
    /** Undefined: a fresh link per request. */
    windowSeconds: number | undefined;
}

export interface SignedLinkPlan {
    /** Undefined: the signer uses the current time. */
    signingDate: Date | undefined;
    expiresInSeconds: number;
    /** Cache-Control for the redirect that carries the link. */
    redirectCacheControl: string;
}

function assertWholeSeconds(name: string, seconds: number): void {
    if (Number.isSafeInteger(seconds) === false || seconds < 1) {
        throw new RangeError(`${name} must be a positive whole number of seconds, got ${seconds}`);
    }
}

/**
 * A stable link is signed at the start of its window and valid for the window plus the lifetime.
 * Whenever it is handed out it has at least the lifetime left, and the redirect may be cached
 * only until the window ends, so a cached redirect always points at a link still valid for the
 * lifetime.
 */
export function planSignedLink(request: SignedLinkRequest): SignedLinkPlan {
    const { nowMilliseconds, lifetimeSeconds, windowSeconds } = request;
    assertWholeSeconds("The link lifetime", lifetimeSeconds);

    if (
        Number.isSafeInteger(nowMilliseconds) === false ||
        nowMilliseconds < 0 ||
        nowMilliseconds > MAX_DATE_MILLISECONDS
    ) {
        throw new RangeError("A signed link needs a valid timestamp in milliseconds");
    }

    if (lifetimeSeconds > MAX_PRESIGNED_SECONDS) {
        throw new RangeError(`A signed link cannot be valid for ${lifetimeSeconds} seconds`);
    }

    if (windowSeconds === undefined) {
        return {
            signingDate: undefined,
            expiresInSeconds: lifetimeSeconds,
            redirectCacheControl: NO_CACHE,
        };
    }

    assertWholeSeconds("The link window", windowSeconds);
    const expiresInSeconds = lifetimeSeconds + windowSeconds;

    if (expiresInSeconds > MAX_PRESIGNED_SECONDS) {
        throw new RangeError(`A signed link cannot be valid for ${expiresInSeconds} seconds`);
    }

    const windowMilliseconds = windowSeconds * MILLISECONDS_PER_SECOND;
    const windowStart = Math.floor(nowMilliseconds / windowMilliseconds) * windowMilliseconds;
    const secondsLeftInWindow = Math.floor(
        (windowStart + windowMilliseconds - nowMilliseconds) / MILLISECONDS_PER_SECOND,
    );

    return {
        signingDate: new Date(windowStart),
        expiresInSeconds,
        redirectCacheControl: `private, max-age=${secondsLeftInWindow}`,
    };
}
