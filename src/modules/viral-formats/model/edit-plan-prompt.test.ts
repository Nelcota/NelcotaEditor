import { describe, expect, it } from "vitest";
import {
    EmptyTranscriptError,
    buildEditPlanPrompt,
} from "#/modules/viral-formats/model/edit-plan-prompt";

const VIDEO_ID = "01a251d1-4d19-785e-89c2-3de5238a28e3";

describe("buildEditPlanPrompt", () => {
    it("gives the planner the transcript times, the video and the adjustments in order", () => {
        const prompt = buildEditPlanPrompt({
            format: "ranking",
            videoId: VIDEO_ID,
            durationSeconds: 30,
            words: [
                { text: "Olha", startSeconds: 1, endSeconds: 1.4 },
                { text: "isso", startSeconds: 1.45, endSeconds: 1.8 },
            ],
            adjustments: ["legendas em amarelo", "sem música"],
        });

        expect(prompt.user).toContain(`videoId: ${VIDEO_ID}`);
        expect(prompt.user).toContain("1.00 1.40 Olha\n1.45 1.80 isso");
        expect(prompt.user).toContain("1. legendas em amarelo\n2. sem música");
        expect(prompt.system).toContain("Ranking:");
    });

    it("refuses a video with no transcribed words", () => {
        expect(() =>
            buildEditPlanPrompt({
                format: "yap",
                videoId: VIDEO_ID,
                durationSeconds: 30,
                words: [],
                adjustments: [],
            }),
        ).toThrow(EmptyTranscriptError);
    });
});
