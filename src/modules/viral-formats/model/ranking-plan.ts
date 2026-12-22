import { z } from "zod";
import {
    MAX_RANKED_ITEMS,
    MIN_RANKED_ITEMS,
    rankedItemSchema,
    rankedItemsCheck,
    rankedPresenterSchema,
    rankedTakesCheck,
} from "#/modules/viral-formats/model/ranked-presenter-plan";

const rankingItem = rankedItemSchema.extend({
    at: rankedItemSchema.shape.at.describe(
        "Edited seconds of the spoken rank, or identification for a list.",
    ),
    namedAt: rankedItemSchema.shape.at
        .optional()
        .describe("When the name is spoken before the rank in a grid."),
    assetId: z
        .uuid()
        .optional()
        .describe("Matching image or silent clip from this batch for the grid card and slot."),
});

export const rankingPlanSchema = rankedPresenterSchema
    .extend({
        style: z
            .enum(["list", "ranking", "ranking-v2"])
            .optional()
            .describe(
                "Use ranking for a yellow grid, ranking-v2 for monochrome or list for a vertical countdown.",
            ),
        items: z
            .array(rankingItem)
            .min(MIN_RANKED_ITEMS)
            .max(MAX_RANKED_ITEMS)
            .describe(
                "Ranked items in playback order. Use the presenter's own ranks, including countdowns from worst to best.",
            ),
    })
    .check(rankedTakesCheck, rankedItemsCheck)
    .refine(
        ({ items, style, visualAssets }) => {
            if (style === undefined || style === "list") {
                return items.every(
                    (item) => item.namedAt === undefined && item.assetId === undefined,
                );
            }

            return (visualAssets?.length ?? 0) === 0;
        },
        { message: "Use namedAt and assetId only on grid items. Use visualAssets only with list." },
    )
    .refine(
        ({ items }) =>
            items.every(
                ({ namedAt, at }, index) =>
                    namedAt === undefined ||
                    (namedAt >= (items[index - 1]?.at ?? 0) && namedAt < at),
            ),
        { message: "A name card must start after the previous reveal and before its own rank." },
    );

export type RankingPlan = z.output<typeof rankingPlanSchema>;
