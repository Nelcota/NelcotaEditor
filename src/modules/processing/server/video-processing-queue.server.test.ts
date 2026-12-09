import { describe, expect, it } from "vitest";
import {
    PROCESS_VIDEO_QUEUE,
    STUDIO_CLIP_RENDER_QUEUE,
    VIDEO_RUN_QUEUES,
    buildVideoRunSendOptions,
} from "#/modules/processing/server/video-processing-queue.server";

const VIDEO_ID = "0194f0c4-1d3e-7c6a-9f00-4c3a1b2d5e6f";

describe("buildVideoRunSendOptions", () => {
    it("keeps one job per video and groups it by its owner", () => {
        const options = buildVideoRunSendOptions({
            videoId: VIDEO_ID,
            userId: "user-1",
            processingStartedAt: null,
        });

        expect(options).toEqual({
            singletonKey: VIDEO_ID,
            group: { id: "user-1" },
            heartbeatSeconds: 60,
            startAfter: 0,
        });
    });

    it("refuses a run without an owner", () => {
        expect(() =>
            buildVideoRunSendOptions({ videoId: VIDEO_ID, userId: "", processingStartedAt: null }),
        ).toThrow(RangeError);
    });

    it("refuses a negative start delay", () => {
        expect(() =>
            buildVideoRunSendOptions({
                videoId: VIDEO_ID,
                userId: "user-1",
                processingStartedAt: null,
                startAfterSeconds: -1,
            }),
        ).toThrow(RangeError);
    });
});

describe("VIDEO_RUN_QUEUES", () => {
    it("counts a Studio render as a live job of its video, like a processing run", () => {
        expect(VIDEO_RUN_QUEUES).toEqual([PROCESS_VIDEO_QUEUE, STUDIO_CLIP_RENDER_QUEUE]);
    });
});
