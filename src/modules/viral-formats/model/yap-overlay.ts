import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { FRAME_WIDTH, buildAssOverlay, toAssTime } from "#/modules/viral-formats/model/ass-overlay";
import type { GamifiedHighlight, GamifiedPlan } from "#/modules/viral-formats/model/gamified-plan";
import {
    captionKeywordKey,
    toPresenterCaptions,
} from "#/modules/viral-formats/model/presenter-captions";

const CENTRE_X = FRAME_WIDTH / 2;
const TOP_CAPTION_Y = 252;
const INSERT_CAPTION_Y = 760;
const CALLOUT_Y = 1090;
const ACCENT = "{\\fnserif\\i1\\c&H32EBBF&}";
const REGULAR = "{\\fnInter\\i0\\c&HFFFFFF&}";
const STYLES = [
    "Style: Caption,Inter,69,&H00FFFFFF,&H00FFFFFF,&H50171717,&H80171717,-1,0,0,0,100,100,0,0,1,4,1,5,86,86,0,1",
    "Style: Callout,serif,100,&H0032EBBF,&H0032EBBF,&H40171717,&H80171717,0,-1,0,0,100,100,0,0,1,3,1,5,86,86,0,1",
];

function captionWord(text: string, keywords: ReadonlySet<string>): string {
    if (keywords.has(captionKeywordKey(text)) === true) {
        return `${ACCENT}${text}${REGULAR}`;
    }

    return text;
}

function toCallout(highlight: GamifiedHighlight): string {
    const animation = `\\pos(${CENTRE_X},${CALLOUT_Y})\\fscx90\\fscy90\\t(0,150,\\fscx100\\fscy100)\\fad(80,90)`;
    return `Dialogue: 1,${toAssTime(highlight.start)},${toAssTime(highlight.end)},Callout,,0,0,0,,{\\q0${animation}}${highlight.label}`;
}

export function buildYapOverlay(plan: GamifiedPlan, words: ReadonlyArray<TranscriptWord>): string {
    const keywords = new Set(plan.keywords.map(captionKeywordKey));
    const assets = plan.visualAssets ?? [];
    const events = toPresenterCaptions(plan, words).map((cue) => {
        let y = TOP_CAPTION_Y;

        if (assets.some((asset) => asset.start < cue.end && asset.end > cue.start) === true) {
            y = INSERT_CAPTION_Y;
        }

        const text = cue.words.map((word) => captionWord(word.text, keywords)).join(" ");
        return `Dialogue: 0,${toAssTime(cue.start)},${toAssTime(cue.end)},Caption,,0,0,0,,{\\q0\\pos(${CENTRE_X},${y})}${text}`;
    });

    return buildAssOverlay(STYLES, [...events, ...plan.highlights.map(toCallout)]);
}
