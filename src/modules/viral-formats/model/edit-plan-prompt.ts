import { z } from "zod";
import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { EDIT_PLAN_GUIDES, PLAN_SCHEMAS } from "#/modules/viral-formats/model/edit-plan-guides";
import type { PlannableFormat } from "#/modules/viral-formats/model/edit-plan-guides";

export interface EditPlanRequest {
    format: PlannableFormat;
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

/**
 * The server fills the video and the batch, and the planner sees no batch assets, so an asset id
 * it wrote would be invented. These fields stay out of its schema and its answers.
 */
const FIELDS_LEFT_TO_THE_SERVER = ["videoId", "sessionId", "visualAssets"] as const;
/** Transcripts round times; a take may end a hair past the measured duration. */
const DURATION_TOLERANCE_SECONDS = 0.05;

const SYSTEM_INTRO = [
    "You edit short vertical videos of a person talking to the camera, usually in Brazilian Portuguese.",
    "Answer with one JSON object that follows the JSON Schema below and nothing else.",
    "Every text shown on screen is in the speaker's language. When adjustments conflict, follow the most recent one.",
].join(" ");

const answerObjectSchema = z.record(z.string(), z.unknown());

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

function isLeftToTheServer(field: string): boolean {
    return FIELDS_LEFT_TO_THE_SERVER.some((serverField) => serverField === field);
}

/**
 * The format's plan schema without the fields left to the server. The plan schemas carry
 * refinements, which zod's omit refuses, so the fields come out of the JSON Schema instead.
 */
export function buildPlannerJsonSchema(format: PlannableFormat): z.core.JSONSchema.BaseSchema {
    const planJsonSchema = z.toJSONSchema(PLAN_SCHEMAS[format], { io: "input" });
    const properties = Object.entries(planJsonSchema.properties ?? {});
    const required = planJsonSchema.required ?? [];

    return {
        ...planJsonSchema,
        properties: Object.fromEntries(
            properties.filter(([field]) => isLeftToTheServer(field) === false),
        ),
        required: required.filter((field) => isLeftToTheServer(field) === false),
    };
}

/** The prompt that asks for one video's plan in a format, from its transcript and adjustments. */
export function buildEditPlanPrompt(request: EditPlanRequest): EditPlanPrompt {
    const { format, durationSeconds, words, adjustments } = request;

    if (words.length === 0) {
        throw new EmptyTranscriptError();
    }

    const jsonSchema = JSON.stringify(buildPlannerJsonSchema(format));

    return {
        system: [SYSTEM_INTRO, EDIT_PLAN_GUIDES[format], `JSON Schema: ${jsonSchema}`].join("\n\n"),
        user: [
            `Raw video duration: ${formatSeconds(durationSeconds)} s`,
            `Adjustments:\n${formatAdjustments(adjustments)}`,
            `Transcript (start end word, in seconds of the raw video):\n${formatTranscript(words)}`,
        ].join("\n\n"),
    };
}

function parseAnswer(answer: string): { isJson: boolean; value: unknown } {
    try {
        const value: unknown = JSON.parse(answer);
        return { isJson: true, value };
    } catch {
        return { isJson: false, value: null };
    }
}

/**
 * Null when the server would accept the planner's answer for the video; otherwise why it would
 * refuse it. The take bounds match assertTakesInside in create-format-edit.server.ts.
 */
export function findPlanRejection(
    video: { format: PlannableFormat; durationSeconds: number },
    answer: string,
): string | null {
    const { format, durationSeconds } = video;
    const parsedAnswer = parseAnswer(answer);

    if (parsedAnswer.isJson === false) {
        return "The answer is not valid JSON.";
    }

    const answerObject = answerObjectSchema.safeParse(parsedAnswer.value);

    if (answerObject.success === false) {
        return "The answer is not a JSON object.";
    }

    const plan = answerObject.data;
    const serverFields = FIELDS_LEFT_TO_THE_SERVER.filter((field) => Object.hasOwn(plan, field));

    if (serverFields.length > 0) {
        return `Leave out ${serverFields.join(", ")}: the plan must not set them.`;
    }

    const result = PLAN_SCHEMAS[format].safeParse({ ...plan, videoId: crypto.randomUUID() });

    if (result.success === false) {
        return z.prettifyError(result.error);
    }

    const lateTake = result.data.takes.find(
        (take) =>
            take.start >= durationSeconds ||
            take.end > durationSeconds + DURATION_TOLERANCE_SECONDS,
    );

    if (lateTake !== undefined) {
        return `A take runs from ${lateTake.start} s to ${lateTake.end} s, past the end of the video at ${formatSeconds(durationSeconds)} s.`;
    }

    return null;
}
