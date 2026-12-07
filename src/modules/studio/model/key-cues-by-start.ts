import type { CaptionCue } from "#/modules/clips/model/clip-studio";

export interface KeyedCue {
    key: string;
    cue: CaptionCue;
}

/**
 * The cues with React keys by start time, so editing one cue keeps the others mounted. The draft
 * lets a cue start up to TIME_TOLERANCE_SECONDS before the previous one ends, so two cues can
 * share a start; the later ones get a count after it.
 */
export function keyCuesByStart(cues: Array<CaptionCue>): Array<KeyedCue> {
    const seenCounts = new Map<number, number>();

    return cues.map((cue) => {
        const startSeconds = cue.startSeconds;
        const seenCount = seenCounts.get(startSeconds) ?? 0;
        seenCounts.set(startSeconds, seenCount + 1);

        if (seenCount === 0) {
            return { key: String(startSeconds), cue };
        }

        return { key: `${startSeconds}#${seenCount}`, cue };
    });
}
