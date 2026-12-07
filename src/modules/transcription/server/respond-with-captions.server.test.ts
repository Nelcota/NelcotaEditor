import { describe, expect, it } from "vitest";
import { respondWithCaptions } from "#/modules/transcription/server/respond-with-captions.server";

const CAPTIONS_URL = "https://nelcota.test/api/videos/1/captions";
const WEB_VTT = "WEBVTT\n\n00:00.000 --> 00:01.000\noi\n";
const HTTP_OK = 200;
const HTTP_NOT_MODIFIED = 304;

function requestWith(headers: Record<string, string>): Request {
    return new Request(CAPTIONS_URL, { headers });
}

describe("respondWithCaptions", () => {
    it("asks the browser to revalidate, since the transcript can be generated again", () => {
        const response = respondWithCaptions(requestWith({}), WEB_VTT);

        expect(response.headers.get("Cache-Control")).toBe("private, no-cache");
        expect(response.headers.get("ETag")).not.toBeNull();
    });

    it("answers 304 when the browser already has these captions", async () => {
        const first = respondWithCaptions(requestWith({}), WEB_VTT);
        const entityTag = first.headers.get("ETag") ?? "";

        const response = respondWithCaptions(requestWith({ "If-None-Match": entityTag }), WEB_VTT);

        expect(response.status).toBe(HTTP_NOT_MODIFIED);
        expect(await response.text()).toBe("");
    });

    it("sends the new captions when the browser holds an older version", async () => {
        const older = respondWithCaptions(requestWith({}), "WEBVTT\n");
        const olderTag = older.headers.get("ETag") ?? "";

        const response = respondWithCaptions(requestWith({ "If-None-Match": olderTag }), WEB_VTT);

        expect(response.status).toBe(HTTP_OK);
        expect(await response.text()).toBe(WEB_VTT);
    });

    it("matches a weak tag from a list, as browsers may send", () => {
        const first = respondWithCaptions(requestWith({}), WEB_VTT);
        const entityTag = first.headers.get("ETag") ?? "";

        const response = respondWithCaptions(
            requestWith({ "If-None-Match": `"other", W/${entityTag}` }),
            WEB_VTT,
        );

        expect(response.status).toBe(HTTP_NOT_MODIFIED);
    });
});
