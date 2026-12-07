import { describe, expect, it } from "vitest";
import {
    EmptyTranscriptError,
    buildEditPlanPrompt,
    buildPlannerJsonSchema,
    findPlanRejection,
} from "#/modules/viral-formats/model/edit-plan-prompt";

const YAP_VIDEO = { format: "yap", durationSeconds: 30 } as const;
const YAP_HIGHLIGHT = { start: 0, end: 1, label: "Dica", kind: "tip" };

describe("buildEditPlanPrompt", () => {
    it("gives the planner the transcript times, the video and the adjustments in order", () => {
        const prompt = buildEditPlanPrompt({
            format: "ranking",
            durationSeconds: 30,
            words: [
                { text: "Olha", startSeconds: 1, endSeconds: 1.4 },
                { text: "isso", startSeconds: 1.45, endSeconds: 1.8 },
            ],
            adjustments: ["legendas em amarelo", "sem música"],
        });

        expect(prompt.user).toContain("Raw video duration: 30.00 s");
        expect(prompt.user).toContain("1.00 1.40 Olha\n1.45 1.80 isso");
        expect(prompt.user).toContain("1. legendas em amarelo\n2. sem música");
        expect(prompt.system).toContain("Ranking:");
    });

    it("refuses a video with no transcribed words", () => {
        expect(() =>
            buildEditPlanPrompt({
                format: "yap",
                durationSeconds: 30,
                words: [],
                adjustments: [],
            }),
        ).toThrow(EmptyTranscriptError);
    });
});

describe("buildPlannerJsonSchema", () => {
    it("leaves the video, the batch and the assets out of the planner's schema", () => {
        const schema = buildPlannerJsonSchema("yap");

        expect(Object.keys(schema.properties ?? {})).toEqual(
            expect.not.arrayContaining(["videoId", "sessionId", "visualAssets"]),
        );
        expect(schema.required).toEqual(expect.not.arrayContaining(["videoId"]));
        expect(schema.properties).toHaveProperty("takes");
    });
});

describe("findPlanRejection", () => {
    it("accepts a plan the server would render", () => {
        const answer = JSON.stringify({
            title: "Dica",
            takes: [{ start: 1, end: 10 }],
            highlights: [YAP_HIGHLIGHT],
        });

        expect(findPlanRejection(YAP_VIDEO, answer)).toBeNull();
    });

    it("refuses visual assets the planner was never given", () => {
        const answer = JSON.stringify({
            title: "Dica",
            takes: [{ start: 1, end: 10 }],
            highlights: [YAP_HIGHLIGHT],
            visualAssets: [{ assetId: "01a251d1-4d19-785e-89c2-3de5238a28e3", start: 0, end: 1 }],
        });

        expect(findPlanRejection(YAP_VIDEO, answer)).toContain("visualAssets");
    });

    it("refuses a take that starts once the video has ended", () => {
        const answer = JSON.stringify({
            title: "Dica",
            takes: [
                { start: 1, end: 10 },
                { start: 30, end: 30.045 },
            ],
            highlights: [YAP_HIGHLIGHT],
        });

        expect(findPlanRejection(YAP_VIDEO, answer)).toContain("past the end of the video");
    });

    it("refuses a take that ends past the video", () => {
        const answer = JSON.stringify({
            title: "Dica",
            takes: [{ start: 20, end: 31 }],
            highlights: [YAP_HIGHLIGHT],
        });

        expect(findPlanRejection(YAP_VIDEO, answer)).toContain("past the end of the video");
    });

    it("refuses an answer that is not a JSON object", () => {
        expect(findPlanRejection(YAP_VIDEO, "[]")).toBe("The answer is not a JSON object.");
    });
});
