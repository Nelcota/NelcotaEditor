import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import { poll } from "#/shared/server/poll.server";
import { logger } from "#/shared/server/logger.server";

const FLUSH_INTERVAL_MILLISECONDS = 1_000;
const MIN_PERCENT = 0;
const MAX_PERCENT = 100;
// At one save a second, about one line every half minute while the database stays down.
const LOG_EVERY_CONSECUTIVE_FAILURES = 30;

/** Tools print odd values now and then (NaN, 100.4); only a whole 0–100 number is saved. */
function toSavablePercent(percent: number): number | null {
    if (Number.isFinite(percent) === false) {
        return null;
    }

    return Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, Math.round(percent)));
}

/** The first failure of a streak is logged, then one in every 30, so an outage cannot flood the log. */
function logSaveFailure(error: unknown, consecutiveFailures: number): void {
    if (consecutiveFailures === 1 || consecutiveFailures % LOG_EVERY_CONSECUTIVE_FAILURES === 0) {
        logger.warn({ error, consecutiveFailures }, "Could not save the stage progress");
    }
}

/**
 * Runs `work`, which may report progress (0–100) as often as it likes, and saves the latest
 * value at most once per second. Tools like yt-dlp print progress many times per second;
 * writing each one to the database would be wasteful.
 */
export async function runWithProgress<Result>(
    work: (report: (percent: number) => void) => Promise<Result>,
    save: (percent: number) => Promise<void>,
): Promise<Result> {
    let latestPercent: number | null = null;
    let savedPercent: number | null = null;
    let consecutiveFailures = 0;
    const report = (percent: number): void => {
        latestPercent = toSavablePercent(percent) ?? latestPercent;
    };

    const flush = Effect.suspend(() => {
        const percent = latestPercent;
        if (percent === null || percent === savedPercent) {
            return Effect.void;
        }

        // Losing a progress update must never discard the completed transcript.
        return Effect.match(
            attempt(() => save(percent)),
            {
                onFailure: (error) => {
                    consecutiveFailures += 1;
                    logSaveFailure(error, consecutiveFailures);
                },
                onSuccess: () => {
                    savedPercent = percent;
                    consecutiveFailures = 0;
                },
            },
        );
    });

    const stage = Effect.scoped(
        Effect.gen(function* () {
            yield* Effect.forkScoped(poll(FLUSH_INTERVAL_MILLISECONDS, flush));
            return yield* attempt(() => work(report));
        }),
    );

    return Effect.runPromise(Effect.ensuring(stage, flush));
}
