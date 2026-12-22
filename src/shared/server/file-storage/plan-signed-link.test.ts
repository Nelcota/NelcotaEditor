import { describe, expect, it } from "vitest";
import { planSignedLink } from "#/shared/server/file-storage/plan-signed-link";

const HOUR_SECONDS = 3_600;
const TEN_PAST_NOON = Date.parse("2026-12-09T12:10:00Z");
const NOON = Date.parse("2026-12-09T12:00:00Z");

describe("planSignedLink", () => {
    it("signs a fresh link that no cache keeps when the route asks for no window", () => {
        const plan = planSignedLink({
            nowMilliseconds: TEN_PAST_NOON,
            lifetimeSeconds: 600,
            windowSeconds: undefined,
        });

        expect(plan).toEqual({
            signingDate: undefined,
            expiresInSeconds: 600,
            redirectCacheControl: "private, no-store",
        });
    });

    it("signs as of the start of the window, so every request inside it gets the same link", () => {
        const early = planSignedLink({
            nowMilliseconds: TEN_PAST_NOON,
            lifetimeSeconds: HOUR_SECONDS,
            windowSeconds: HOUR_SECONDS,
        });
        const late = planSignedLink({
            nowMilliseconds: NOON + 59 * 60 * 1_000,
            lifetimeSeconds: HOUR_SECONDS,
            windowSeconds: HOUR_SECONDS,
        });

        expect(early.signingDate).toEqual(new Date(NOON));
        expect(late.signingDate).toEqual(early.signingDate);
        expect(early.expiresInSeconds).toBe(2 * HOUR_SECONDS);
    });

    it("caches the redirect only until the window ends, while the link has a lifetime left", () => {
        const plan = planSignedLink({
            nowMilliseconds: TEN_PAST_NOON,
            lifetimeSeconds: HOUR_SECONDS,
            windowSeconds: HOUR_SECONDS,
        });
        const cacheSeconds = 50 * 60;
        const signedAt = plan.signingDate?.getTime() ?? Number.NaN;
        const validUntil = signedAt + plan.expiresInSeconds * 1_000;
        const cachedUntil = TEN_PAST_NOON + cacheSeconds * 1_000;

        expect(plan.redirectCacheControl).toBe(`private, max-age=${cacheSeconds}`);
        expect(validUntil - cachedUntil).toBe(HOUR_SECONDS * 1_000);
    });

    it("refuses a window that would make the link outlive what SigV4 allows", () => {
        expect(() =>
            planSignedLink({
                nowMilliseconds: NOON,
                lifetimeSeconds: HOUR_SECONDS,
                windowSeconds: 7 * 24 * HOUR_SECONDS,
            }),
        ).toThrow(RangeError);
    });

    it("refuses a window that is not a positive whole number of seconds", () => {
        expect(() =>
            planSignedLink({ nowMilliseconds: NOON, lifetimeSeconds: 600, windowSeconds: 0 }),
        ).toThrow(RangeError);
    });

    it("rejects a fresh link past the maximum lifetime", () => {
        expect(() =>
            planSignedLink({
                nowMilliseconds: NOON,
                lifetimeSeconds: 7 * 24 * HOUR_SECONDS + 1,
                windowSeconds: undefined,
            }),
        ).toThrow(RangeError);
    });

    it("never returns an invalid date or a non-finite cache duration", () => {
        for (const nowMilliseconds of [
            Number.NaN,
            Number.POSITIVE_INFINITY,
            Number.MAX_SAFE_INTEGER,
        ]) {
            expect(() =>
                planSignedLink({
                    nowMilliseconds,
                    lifetimeSeconds: 600,
                    windowSeconds: HOUR_SECONDS,
                }),
            ).toThrow(RangeError);
        }
    });
});
