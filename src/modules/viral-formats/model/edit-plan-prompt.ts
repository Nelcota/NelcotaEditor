import { z } from "zod";
import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { EDIT_PLAN_GUIDES, PLAN_SCHEMAS } from "#/modules/viral-formats/model/edit-plan-guides";
import type { PlannableFormat } from "#/modules/viral-formats/model/edit-plan-guides";

export interface EditPlanRequest {
    format: PlannableFormat;
    videoId: string;
    durationSeconds: number;
    words: ReadonlyArray<TranscriptWord>;
    /** The person's adjustments for this format, oldest first. */
    adjustments: ReadonlyArray<string>;
}

export interface EditPlanPrompt {
    system: string;
    user: string;
}

export class EmptyTranscriptError extends Error {
    constructor() {
        super("An edit plan needs a transcript with at least one word");
        this.name = "EmptyTranscriptError";
    }
}

const SYSTEM_INTRO = [
    "You edit short vertical videos of a person talking to the camera, usually in Brazilian Portuguese.",
    "Answer with one JSON object that follows the JSON Schema below and nothing else.",
    "Every text shown on screen is in the speaker's language. When adjustments conflict, follow the most recent one.",
].join(" ");

function formatSeconds(seconds: number): string {
    return seconds.toFixed(2);
}

/** One word per line, so the planner reads exact times without JSON noise. */
function formatTranscript(words: ReadonlyArray<TranscriptWord>): string {
    return words
        .map(
            (word) =>
                `${formatSeconds(word.startSeconds)} ${formatSeconds(word.endSeconds)} ${word.text}`,
        )
        .join("\n");
}

function formatAdjustments(adjustments: ReadonlyArray<string>): string {
    if (adjustments.length === 0) {
        return "None.";
    }

    return adjustments.map((adjustment, index) => `${index + 1}. ${adjustment}`).join("\n");
}

/** The prompt that asks for one video's plan in a format, from its transcript and adjustments. */
export function buildEditPlanPrompt(request: EditPlanRequest): EditPlanPrompt {
    const { format, videoId, durationSeconds, words, adjustments } = request;

    if (words.length === 0) {
        throw new EmptyTranscriptError();
    }

    const jsonSchema = JSON.stringify(z.toJSONSchema(PLAN_SCHEMAS[format], { io: "input" }));

    return {
        system: [SYSTEM_INTRO, EDIT_PLAN_GUIDES[format], `JSON Schema: ${jsonSchema}`].join("\n\n"),
        user: [
            `videoId: ${videoId}`,
            `Raw video duration: ${formatSeconds(durationSeconds)} s`,
            `Adjustments:\n${formatAdjustments(adjustments)}`,
            `Transcript (start end word, in seconds of the raw video):\n${formatTranscript(words)}`,
        ].join("\n\n"),
    };
}
