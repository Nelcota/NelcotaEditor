import { describe, expect, it } from "vitest";
import { serveFormatExample } from "#/modules/viral-formats/server/serve-format-example.server";

const EXAMPLE_URL = "http://localhost/api/viral-formats/contrast-example.mp4";

describe("serveFormatExample", () => {
    it("answers a range request with only those bytes, cacheable for a week", async () => {
        const request = new Request(EXAMPLE_URL, { headers: { range: "bytes=0-99" } });

        const response = await serveFormatExample(request, "contrast-example.mp4");
        const body = await response.arrayBuffer();

        expect(response.status).toBe(206);
        expect(response.headers.get("content-range")).toMatch(/^bytes 0-99\/\d+$/);
        expect(response.headers.get("cache-control")).toBe("public, max-age=604800");
        expect(body.byteLength).toBe(100);
    });

    it("refuses a name that is not a format's example", async () => {
        const response = await serveFormatExample(new Request(EXAMPLE_URL), "../package.json");

        expect(response.status).toBe(404);
    });
});
