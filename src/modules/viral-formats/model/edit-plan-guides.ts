import { z } from "zod";
import { contrastPlanSchema } from "#/modules/viral-formats/model/contrast-plan";
import { dynamicCaptionsPlanSchema } from "#/modules/viral-formats/model/dynamic-captions-plan";
import { gamifiedPlanSchema } from "#/modules/viral-formats/model/gamified-plan";
import { rankingPlanSchema } from "#/modules/viral-formats/model/ranking-plan";

/**
 * Formats the server can plan from the transcript alone. Tela dividida needs other videos of the
 * person as examples and Hacking takes no new edits, so both stay with the person's Claude.
 */
export const PLANNABLE_FORMATS = [
    "this-or-that",
    "generic",
    "yap",
    "dynamic-captions",
    "ranking",
] as const;

export type PlannableFormat = (typeof PLANNABLE_FORMATS)[number];

export const plannableFormatSchema = z.enum(PLANNABLE_FORMATS);

export const PLAN_SCHEMAS = {
    "this-or-that": contrastPlanSchema,
    generic: gamifiedPlanSchema,
    yap: gamifiedPlanSchema,
    "dynamic-captions": dynamicCaptionsPlanSchema,
    ranking: rankingPlanSchema,
} as const satisfies Record<PlannableFormat, z.ZodType>;

const TAKES_RULE =
    "Takes are seconds of the raw video. Keep the last clean take of each sentence in playback order, drop restarts and false starts, cut pauses longer than about 0.28 s, and never cut a word in half.";
const EDITED_TIME_RULE =
    "Every other time is seconds of the edited video: the takes played one after the other, starting at 0.";

/** What each format looks like and how to fill its plan, written for a planner with no tools. */
export const EDIT_PLAN_GUIDES: Readonly<Record<PlannableFormat, string>> = {
    "this-or-that": [
        "Contraste: a vertical presenter, a topic header, and BOM and RUIM markers beside each option the speaker evaluates.",
        TAKES_RULE,
        "Write a short topic and label each option with the speaker's own words. Set good or bad from what they say; never invent a verdict.",
        "Comparisons must not overlap. Leave the intro and closing free of labels unless an option is evaluated there.",
        EDITED_TIME_RULE,
    ].join(" "),
    generic: [
        "Dinâmico gamificado: quick cuts, short captions with coloured keywords, and a brief zoom, icon and cue sound on a few highlights.",
        TAKES_RULE,
        "Keep reactions and the final call to action. Choose single spoken words as keywords. Add a few short highlights grounded in the speech: step for instructions, tip for advice, emphasis for a turning point or result. Do not repeat a caption word for word in a highlight.",
        "Highlights are in order and do not overlap.",
        EDITED_TIME_RULE,
    ].join(" "),
    yap: [
        "Yap: quick cuts, white captions with lime accents at the top, and animated callouts with a brief punch-in and cue sound.",
        TAKES_RULE,
        "Keep the opening hook and the call to action. Choose single spoken words as keywords. Add a few short callouts in the speaker's language: step for instructions, tip for advice, emphasis for a hook or result.",
        "Highlights are in order and do not overlap.",
        EDITED_TIME_RULE,
    ].join(" "),
    "dynamic-captions": [
        "Legenda Dinâmica: a centred horizontal strip in a portrait frame, jump cuts, and white words revealed one by one with a few bold accents.",
        TAKES_RULE,
        "Takes stay in source order without overlap. Keep the opening hook, the story and the final call to action. Pick a few single spoken words to set in bold; the transcript supplies the captions.",
    ].join(" "),
    ranking: [
        "Ranking: a vertical list ordered by rank, each label hidden until it is said and the current item highlighted, with white captions.",
        TAKES_RULE,
        "Keep the intro, every ranked item and the closing. Use two to ten items that are actually said and keep the speaker's ranking; for a countdown reveal the highest number first. Never invent items or ranks.",
        "List items in the order they are revealed, with at set to when each label is first said. Use a short topic and labels in the speaker's language. Set outroAt at the start of a separate closing.",
        EDITED_TIME_RULE,
    ].join(" "),
};
