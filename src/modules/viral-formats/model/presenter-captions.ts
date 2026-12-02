import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { measureCutSeconds } from "#/modules/viral-formats/model/presenter-plan";
import type { PresenterPlan } from "#/modules/viral-formats/model/presenter-plan";
import { toPresenterWords } from "#/modules/viral-formats/model/presenter-timeline";
import type { CutWord } from "#/modules/viral-formats/model/presenter-timeline";

const MAX_CAPTION_WORDS = 4;
const MAX_CAPTION_LENGTH = 32;
const MAX_CAPTION_SECONDS = 1.6;
const MAX_JOIN_GAP_SECONDS = 0.28;
const MIN_CAPTION_SECONDS = 0.24;
const SENTENCE_END = /[.!?…][”"')\]]*$/u;

interface CaptionCue {
    start: number;
    end: number;
    words: Array<CutWord>;
}

export function captionKeywordKey(text: string): string {
    return text
        .normalize("NFC")
        .toLocaleLowerCase("pt-BR")
        .replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

function cleanCaptionWord(text: string): string {
    return text
        .replace(/[{}\\]/gu, "")
        .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ")
        .trim();
}

function canJoinCue(cue: CaptionCue, word: CutWord, maxWords: number): boolean {
    const lastWord = cue.words.at(-1)?.text ?? "";
    const line = cue.words.map((entry) => entry.text).join(" ");

    return (
        SENTENCE_END.test(lastWord) === false &&
        cue.words.length < maxWords &&
        line.length + 1 + word.text.length <= MAX_CAPTION_LENGTH &&
        word.start - cue.end <= MAX_JOIN_GAP_SECONDS &&
        word.end - cue.start <= MAX_CAPTION_SECONDS
    );
}

function groupCaptions(words: ReadonlyArray<CutWord>, maxWords: number): Array<CaptionCue> {
    const cues: Array<CaptionCue> = [];

    for (const word of words) {
        const text = cleanCaptionWord(word.text);

        if (text.length === 0) {
            continue;
        }

        const cue = cues.at(-1);
        const cleanedWord = { ...word, text };

        if (cue !== undefined && canJoinCue(cue, cleanedWord, maxWords) === true) {
            cue.words.push(cleanedWord);
            cue.end = Math.max(cue.end, word.end);
            continue;
        }

        cues.push({ start: word.start, end: word.end, words: [cleanedWord] });
    }

    return cues;
}

export function toPresenterCaptions(
    plan: PresenterPlan,
    words: ReadonlyArray<TranscriptWord>,
    maxWords = MAX_CAPTION_WORDS,
): Array<CaptionCue> {
    const cues = groupCaptions(toPresenterWords(plan.takes, words), maxWords);
    const duration = measureCutSeconds(plan.takes);

    return cues.map((cue, index) => {
        const nextStart = cues[index + 1]?.start ?? duration;
        const end = Math.min(nextStart, Math.max(cue.end, cue.start + MIN_CAPTION_SECONDS));
        return { ...cue, end };
    });
}
