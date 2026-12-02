import { z } from "zod";
import {
    MAX_CUT_SECONDS,
    measureCutSeconds,
    overlayTextSchema,
    presenterPlanSchema,
} from "#/modules/viral-formats/model/presenter-plan";

const MIN_TAKE_SECONDS = 0.1;
const TIMESTAMP_PRECISION = 1_000;
const MAX_KEYWORDS = 36;
const MAX_KEYWORD_LENGTH = 30;

export const dynamicCaptionsPlanSchema = presenterPlanSchema
    .omit({ visualAssets: true })
    .extend({
        keywords: z
            .array(overlayTextSchema.max(MAX_KEYWORD_LENGTH).regex(/^[\p{L}\p{M}\p{N}’'-]+$/u))
            .max(MAX_KEYWORDS)
            .default([])
            .describe("Individual spoken words to emphasise in white bold text."),
    })
    .refine((plan) => measureCutSeconds(plan.takes) <= MAX_CUT_SECONDS, {
        path: ["takes"],
        message: `The edited video can be at most ${MAX_CUT_SECONDS} seconds long.`,
    })
    .refine(
        (plan) =>
            plan.takes.every(
                (take, index) =>
                    take.start >= (plan.takes[index - 1]?.end ?? 0) &&
                    Math.round((take.end - take.start) * TIMESTAMP_PRECISION) >=
                        MIN_TAKE_SECONDS * TIMESTAMP_PRECISION,
            ),
        {
            path: ["takes"],
            message: `Use ordered, non-overlapping takes of at least ${MIN_TAKE_SECONDS} seconds.`,
        },
    );

export type DynamicCaptionsPlan = z.output<typeof dynamicCaptionsPlanSchema>;
