import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import {
    FRAME_HEIGHT,
    FRAME_WIDTH,
    buildAssOverlay,
    toAssTime,
} from "#/modules/viral-formats/model/ass-overlay";
import type { DynamicCaptionsPlan } from "#/modules/viral-formats/model/dynamic-captions-plan";
import {
    captionKeywordKey,
    toPresenterCaptions,
} from "#/modules/viral-formats/model/presenter-captions";

export const CAPTION_STRIP_HEIGHT = 608;
const STRIP_TOP = (FRAME_HEIGHT - CAPTION_STRIP_HEIGHT) / 2;
const STRIP_BOTTOM = STRIP_TOP + CAPTION_STRIP_HEIGHT;
const CENTRE_X = FRAME_WIDTH / 2;
const CAPTION_Y = STRIP_BOTTOM - 104;
const WORDS_PER_LINE = 3;
const CAPTION_STYLE =
    "Style: Caption,Inter,60,&H00FDFBFC,&H00FDFBFC,&H78111111,&H90111111,0,0,0,0,100,100,0,0,1,2,2,5,54,54,0,1";
const EMPHASIS = "{\\b1\\fs81}";
const REGULAR = "{\\b0\\fs60}";
const HIDDEN = "{\\alpha&HFF&}";

type Caption = ReturnType<typeof toPresenterCaptions>[number];

function styleWord(text: string, isEmphasised: boolean, isFirstHidden: boolean): string {
    let style = REGULAR;
    let visibility = "";

    if (isEmphasised === true) {
        style = EMPHASIS;
    }

    if (isFirstHidden === true) {
        visibility = HIDDEN;
    }

    return `${visibility}${style}${text}`;
}

function toProgressiveEvents(
    cue: Caption,
    emphasisIndex: number,
    isAnimated: boolean,
): Array<string> {
    const words = cue.words;
    const clip = `\\clip(0,${STRIP_TOP},${FRAME_WIDTH},${STRIP_BOTTOM})`;

    return words.flatMap((word, index) => {
        const nextStart = words[index + 1]?.start ?? cue.end;
        const start = toAssTime(word.start);
        const end = toAssTime(nextStart);

        if (start === end || word.start >= nextStart) {
            return [];
        }

        let position = `\\pos(${CENTRE_X},${CAPTION_Y})`;

        if (isAnimated === true && index === emphasisIndex) {
            position = `\\move(${CENTRE_X},${CAPTION_Y + 10},${CENTRE_X},${CAPTION_Y},0,100)\\blur2\\t(0,100,\\blur0)`;
        }

        // Hidden words keep the same width when the line is gradually revealed.
        const line = words.map((entry, wordIndex) =>
            styleWord(entry.text, wordIndex === emphasisIndex, wordIndex === index + 1),
        );

        return [
            `Dialogue: 0,${start},${end},Caption,,0,0,0,,{${clip}\\q0${position}}${line.join(" ")}`,
        ];
    });
}

export function buildDynamicCaptionsOverlay(
    plan: DynamicCaptionsPlan,
    words: ReadonlyArray<TranscriptWord>,
): string {
    const keywords = new Set(plan.keywords.map(captionKeywordKey));
    const cues = toPresenterCaptions(plan, words, WORDS_PER_LINE);
    const events = cues.flatMap((cue, index) =>
        toProgressiveEvents(
            cue,
            cue.words.findIndex((word) => keywords.has(captionKeywordKey(word.text))),
            index % 2 === 0,
        ),
    );

    return buildAssOverlay([CAPTION_STYLE], events);
}
