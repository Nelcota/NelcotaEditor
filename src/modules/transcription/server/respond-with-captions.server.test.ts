import { describe, expect, it, vi } from "vitest";
import {
    respondWithCaptions,
    toCaptionsEntityTag,
} from "#/modules/transcription/server/respond-with-captions.server";

const CAPTIONS_URL = "https://nelcota.test/api/videos/1/captions";
const WEB_VTT = "WEBVTT\n\n00:00.000 --> 00:01.000\noi\n";
const VERSION = { createdAt: new Date("2026-01-02T03:04:05Z"), rowVersion: "812" };
const HTTP_OK = 200;
const HTTP_NOT_MODIFIED = 304;
const HTTP_NOT_FOUND = 404;

function requestWith(headers: Record<string, string>): Request {
    return new Request(CAPTIONS_URL, { headers });
}

function sourceWith(webVtt: string | null): Parameters<typeof respondWithCaptions>[1] & {
    loadWebVtt: ReturnType<typeof vi.fn<() => Promise<string | null>>>;
} {
    return { version: VERSION, loadWebVtt: vi.fn(async () => webVtt) };
}

describe("respondWithCaptions", () => {
    it("asks the browser to revalidate, since the transcript can be generated again", async () => {
        const response = await respondWithCaptions(requestWith({}), sourceWith(WEB_VTT));

        expect(response.headers.get("Cache-Control")).toBe("private, no-cache");
        expect(response.headers.get("ETag")).toBe(toCaptionsEntityTag(VERSION));
        expect(await response.text()).toBe(WEB_VTT);
    });

    it("answers 304 without loading the words when the browser has this version", async () => {
        const source = sourceWith(WEB_VTT);
        const entityTag = toCaptionsEntityTag(VERSION);

        const response = await respondWithCaptions(
            requestWith({ "If-None-Match": entityTag }),
            source,
        );

        expect(response.status).toBe(HTTP_NOT_MODIFIED);
        expect(await response.text()).toBe("");
        expect(source.loadWebVtt).not.toHaveBeenCalled();
    });

    it("sends the new captions when the transcript was written again", async () => {
        const olderTag = toCaptionsEntityTag({ ...VERSION, rowVersion: "700" });

        const response = await respondWithCaptions(
            requestWith({ "If-None-Match": olderTag }),
            sourceWith(WEB_VTT),
        );

        expect(response.status).toBe(HTTP_OK);
        expect(await response.text()).toBe(WEB_VTT);
    });

    it("matches a weak tag from a list, as browsers may send", async () => {
        const entityTag = toCaptionsEntityTag(VERSION);

        const response = await respondWithCaptions(
            requestWith({ "If-None-Match": `"other", W/${entityTag}` }),
            sourceWith(WEB_VTT),
        );

        expect(response.status).toBe(HTTP_NOT_MODIFIED);
    });

    it("answers 404 when the stored transcript cannot be read", async () => {
        const response = await respondWithCaptions(requestWith({}), sourceWith(null));

        expect(response.status).toBe(HTTP_NOT_FOUND);
    });
});
