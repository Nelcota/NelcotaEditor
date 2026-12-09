import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import {
    invalidateAfterClipsReady,
    invalidateFinishedStudios,
} from "#/modules/videos/model/video-queries";

// Server functions are the network calls; outside the app's build they load the server's environment.
vi.mock("#/modules/videos/server/video-functions", () => ({
    getVideoDetails: vi.fn(),
    listVideos: vi.fn(),
}));

const VIDEO_ID = "video-1";
const DETAILS_KEY = ["videos", VIDEO_ID];
const LIST_KEY = ["videos", "list", { query: "" }];
const OVERVIEW_KEY = ["videos", "overview", 30];
const STUDIO_CLIP_KEY = ["videos", VIDEO_ID, "studio", "clip-1"];
const STUDIO_WORDS_KEY = ["videos", VIDEO_ID, "studio", "words"];
const OTHER_STUDIO_CLIP_KEY = ["videos", "video-2", "studio", "clip-9"];

function seedQueries(keys: Array<Array<unknown>>): QueryClient {
    const queryClient = new QueryClient();

    for (const key of keys) {
        queryClient.setQueryData(key, {});
    }

    return queryClient;
}

function isInvalidated(queryClient: QueryClient, key: Array<unknown>): boolean | undefined {
    return queryClient.getQueryState(key)?.isInvalidated;
}

describe("invalidateAfterClipsReady", () => {
    it("refreshes the open video and the Painel but not the lists the poll already wrote", async () => {
        const queryClient = seedQueries([DETAILS_KEY, LIST_KEY, OVERVIEW_KEY, STUDIO_CLIP_KEY]);

        await invalidateAfterClipsReady(queryClient);

        expect(isInvalidated(queryClient, DETAILS_KEY)).toBe(true);
        expect(isInvalidated(queryClient, OVERVIEW_KEY)).toBe(true);
        expect(isInvalidated(queryClient, LIST_KEY)).toBe(false);
        expect(isInvalidated(queryClient, STUDIO_CLIP_KEY)).toBe(false);
    });
});

describe("invalidateFinishedStudios", () => {
    it("refreshes the finished video's clip states and keeps its words", async () => {
        const queryClient = seedQueries([STUDIO_CLIP_KEY, STUDIO_WORDS_KEY, OTHER_STUDIO_CLIP_KEY]);

        await invalidateFinishedStudios(queryClient, [VIDEO_ID]);

        expect(isInvalidated(queryClient, STUDIO_CLIP_KEY)).toBe(true);
        expect(isInvalidated(queryClient, STUDIO_WORDS_KEY)).toBe(false);
        expect(isInvalidated(queryClient, OTHER_STUDIO_CLIP_KEY)).toBe(false);
    });
});
