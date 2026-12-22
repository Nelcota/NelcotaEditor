import * as Effect from "effect/Effect";

// The deadline must keep covering the response body after fetch resolves with headers.
export function requestWithDeadline(
    url: string | URL,
    options: Omit<RequestInit, "signal">,
    timeoutMs: number,
): Effect.Effect<Response, unknown> {
    if (Number.isSafeInteger(timeoutMs) === false || timeoutMs < 1) {
        throw new RangeError("A request needs a positive timeout in milliseconds");
    }

    return Effect.tryPromise({
        try: (interruption) => {
            const signal = AbortSignal.any([interruption, AbortSignal.timeout(timeoutMs)]);
            return fetch(url, { ...options, signal });
        },
        catch: (cause) => cause,
    });
}
