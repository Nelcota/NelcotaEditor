import { useEffect, useState } from "react";

const TICK_MILLISECONDS = 5_000;
const MILLISECONDS_PER_SECOND = 1_000;
const PERCENT = 100;
// Below this the pace is mostly noise (queue wait, download start), so no estimate is shown.
export const MIN_PERCENT_FOR_ESTIMATE = 5;

export interface ProcessingTiming {
    /** Seconds since this run was asked for; null before the first client tick. */
    elapsedSeconds: number | null;
    secondsLeft: number | null;
}

const NO_TIMING: ProcessingTiming = { elapsedSeconds: null, secondsLeft: null };

/** The current time, ticking; null on the server and the first render, so hydration matches. */
function useNow(): number | null {
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        const tick = (): void => setNow(Date.now());
        const firstTick = setTimeout(tick, 0);
        const interval = setInterval(tick, TICK_MILLISECONDS);

        return () => {
            clearTimeout(firstTick);
            clearInterval(interval);
        };
    }, []);

    return now;
}

/** The pace so far, stretched over what is left; null when there is no pace to trust. */
function estimateSecondsLeft(elapsedSeconds: number, progressPercent: number): number | null {
    if (Number.isFinite(progressPercent) === false || Number.isFinite(elapsedSeconds) === false) {
        return null;
    }

    // A clock behind the server's makes the video look created in the future.
    if (elapsedSeconds <= 0) {
        return null;
    }

    // The minimum also keeps the division away from zero.
    if (progressPercent < MIN_PERCENT_FOR_ESTIMATE || progressPercent >= PERCENT) {
        return null;
    }

    return (elapsedSeconds * (PERCENT - progressPercent)) / progressPercent;
}

/**
 * How long this run has taken and how long is left, from how fast it has gone since it was asked
 * for (not since the video was created: a re-render days later would look like it took days). It
 * counts any time spent waiting in the queue, so the estimate errs on the long side ("cerca de").
 */
export function useProcessingTiming(
    processingStartedAt: string | null,
    progressPercent: number,
): ProcessingTiming {
    const now = useNow();

    // Videos from before the run start was recorded: no honest pace to show.
    if (now === null || processingStartedAt === null) {
        return NO_TIMING;
    }

    const startedAt = new Date(processingStartedAt).getTime();

    if (Number.isNaN(startedAt) === true) {
        return NO_TIMING;
    }

    const elapsedSeconds = Math.max(0, (now - startedAt) / MILLISECONDS_PER_SECOND);

    return { elapsedSeconds, secondsLeft: estimateSecondsLeft(elapsedSeconds, progressPercent) };
}
