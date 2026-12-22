import { memo, useEffect, useRef } from "react";
import type { TranscriptLineView } from "#/modules/transcription/model/transcript-view";
import { findLastStartedIndex } from "#/modules/videos/model/find-last-started-index";
import { cn } from "#/shared/ui/cn";
import { formatClock } from "#/shared/ui/format";

interface TranscriptLinesProps {
    lines: Array<TranscriptLineView>;
    currentSeconds: number;
    onSeek: (seconds: number) => void;
}

/** The line the original is playing now; -1 between lines. Lines come sorted by start. */
function findPlayingIndex(lines: Array<TranscriptLineView>, currentSeconds: number): number {
    const index = findLastStartedIndex(lines, currentSeconds);
    const line = lines[index];

    if (line === undefined || currentSeconds >= line.endSeconds) {
        return -1;
    }

    return index;
}

function toAriaCurrent(isPlaying: boolean): "time" | undefined {
    if (isPlaying === false) {
        return undefined;
    }

    return "time";
}

interface TranscriptLineProps {
    line: TranscriptLineView;
    isPlaying: boolean;
    onSeek: (seconds: number) => void;
}

/**
 * Memoized by hand on purpose: the React Compiler does not memoize per item inside a list's map,
 * and on each player tick only the line that starts or stops playing should re-render.
 */
const TranscriptLine = memo(function TranscriptLine({
    line,
    isPlaying,
    onSeek,
}: TranscriptLineProps) {
    return (
        <li className="min-w-0 nth-[n+13]:list-row-lazy">
            <button
                type="button"
                onClick={() => onSeek(line.startSeconds)}
                aria-current={toAriaCurrent(isPlaying)}
                // The first panel of lines needs its actual height before scrolling, even below the fold.
                className={cn(
                    "grid w-full grid-cols-1 gap-1 @sm/transcript:grid-cols-[3.5rem_minmax(0,1fr)] @sm/transcript:gap-3 rounded-lg px-2.5 py-2 text-start text-sm outline-none transition-colors hover:bg-secondary focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-inset motion-safe:active:scale-99",
                    "aria-[current=time]:bg-accent",
                )}
            >
                <span className="pt-px text-xs font-semibold text-muted-foreground tabular-nums">
                    {formatClock(line.startSeconds)}
                </span>
                <span className="min-w-0 max-w-prose wrap-anywhere">{line.text}</span>
            </button>
        </li>
    );
});

/**
 * A seek handler that keeps its identity across renders while calling the newest one, so the
 * memoized lines are not re-rendered just because the parent made a new function.
 */
function useStableSeek(onSeek: (seconds: number) => void): (seconds: number) => void {
    const onSeekRef = useRef(onSeek);

    useEffect(() => {
        onSeekRef.current = onSeek;
    }, [onSeek]);

    return (seconds: number) => onSeekRef.current(seconds);
}

/** Every line is a button: it moves the original video to where the line is said. */
export function TranscriptLines({ lines, currentSeconds, onSeek }: TranscriptLinesProps) {
    const playingIndex = findPlayingIndex(lines, currentSeconds);
    const stableSeek = useStableSeek(onSeek);

    return (
        <ol className="@container/transcript grid max-h-112 grid-cols-1 gap-0.5 overflow-y-auto rounded-xl border bg-background/40 p-1.5">
            {lines.map((line, index) => (
                <TranscriptLine
                    key={`${line.startSeconds}-${line.endSeconds}`}
                    line={line}
                    isPlaying={index === playingIndex}
                    onSeek={stableSeek}
                />
            ))}
        </ol>
    );
}
