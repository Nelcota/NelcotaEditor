import { z } from "zod";

const MAX_SOURCE_SECONDS = 4 * 60 * 60;
const MAX_TAKES = 300;
const MAX_VISUAL_ASSETS = 6;
export const MAX_EDIT_TITLE_LENGTH = 120;
export const MAX_CUT_SECONDS = 3 * 60;

export const sourceSecondsSchema = z.number().finite().nonnegative().max(MAX_SOURCE_SECONDS);

// ASS treats braces and backslashes as tags. Text must not open a tag or start a new event.
export const overlayTextSchema = z
    .string()
    .trim()
    .min(1)
    .regex(/^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}{}\\]+$/u);

const takeSchema = z
    .object({
        start: sourceSecondsSchema.describe("Start of the kept take, in seconds of the raw video."),
        end: sourceSecondsSchema.describe("End of the kept take, in seconds of the raw video."),
    })
    .refine((take) => take.end > take.start, { message: "A take must end after it starts." });

const visualAssetSchema = z
    .object({
        assetId: z.uuid().describe("An image or video asset id from the batch in list_edit_queue."),
        start: z
            .number()
            .finite()
            .nonnegative()
            .max(MAX_CUT_SECONDS)
            .describe("When to show the asset, in seconds of the edited video."),
        end: z
            .number()
            .finite()
            .positive()
            .max(MAX_CUT_SECONDS)
            .describe("When to hide the asset, in seconds of the edited video."),
    })
    .refine((asset) => asset.end > asset.start, { message: "An asset must end after it starts." });

export const presenterPlanSchema = z.object({
    videoId: z
        .uuid()
        .describe("The raw talking-head video from list_edit_queue or list_my_videos."),
    sessionId: z
        .uuid()
        .optional()
        .describe("The batch from list_edit_queue. Omit for a standalone edit requested in chat."),
    title: z.string().trim().min(1).max(MAX_EDIT_TITLE_LENGTH),
    takes: z.array(takeSchema).min(1).max(MAX_TAKES),
    visualAssets: z
        .array(visualAssetSchema)
        .max(MAX_VISUAL_ASSETS)
        .optional()
        .describe(
            "Optional non-overlapping visual inserts. Displayed in the upper part of the frame, without replacing the presenter's audio.",
        ),
});

export type PresenterPlan = z.output<typeof presenterPlanSchema>;
export type EditVisualAsset = z.infer<typeof visualAssetSchema>;
export type PresenterTake = z.output<typeof takeSchema>;

export function measureCutSeconds(takes: ReadonlyArray<PresenterTake>): number {
    return takes.reduce((total, take) => total + (take.end - take.start), 0);
}

// Transcript timestamps can round slightly past the probed duration.
export const DURATION_TOLERANCE_SECONDS = 0.05;

export function findTakeTimingIssue(
    takes: ReadonlyArray<PresenterTake>,
    durationSeconds: number | null,
): string | null {
    if (
        durationSeconds === null ||
        Number.isFinite(durationSeconds) === false ||
        durationSeconds <= 0
    ) {
        return "The video duration is unavailable. Try again once it is processed.";
    }

    if (takes.length === 0) {
        return "Include at least one take.";
    }

    if (
        takes.some(
            ({ start, end }) =>
                Number.isFinite(start) === false ||
                Number.isFinite(end) === false ||
                start < 0 ||
                end <= start,
        )
    ) {
        return "Each take needs a valid start and a later end.";
    }

    const lateTake = takes.find(
        (take) =>
            take.start >= durationSeconds ||
            take.end > durationSeconds + DURATION_TOLERANCE_SECONDS,
    );
    if (lateTake !== undefined) {
        return `A take ends at ${lateTake.end}s, after the video ends at ${durationSeconds.toFixed(2)}s.`;
    }

    return null;
}
