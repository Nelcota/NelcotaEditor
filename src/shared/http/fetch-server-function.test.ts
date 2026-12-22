import { afterEach, describe, expect, it, vi } from "vitest";
import { X_TSS_SERIALIZED } from "@tanstack/react-start";
import { fetchServerFunction } from "#/shared/http/fetch-server-function";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("fetchServerFunction", () => {
    it.each([
        Response.json({ message: "internal details" }, { status: 500 }),
        new Response("internal details", { status: 502 }),
        new Response(null, { status: 403 }),
    ])("rejects unrecognized HTTP failures without exposing the body", async (response) => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
        const request = fetchServerFunction("/_serverFn/test");
        await expect(request).rejects.toThrow(TypeError);
        await expect(request).rejects.not.toThrow("internal details");
    });

    it.each([
        new Response(null, { status: 204 }),
        Response.json({}, { status: 500, headers: { [X_TSS_SERIALIZED]: "true" } }),
    ])("leaves successful and serialized responses for Start to decode", async (response) => {
        const transport = vi.fn().mockResolvedValue(response);
        vi.stubGlobal("fetch", transport);
        const init = { signal: AbortSignal.timeout(1000), keepalive: true };
        expect(await fetchServerFunction("/_serverFn/test", init)).toBe(response);
        expect(transport).toHaveBeenCalledWith("/_serverFn/test", init);
        expect(response.bodyUsed).toBe(false);
    });
});
