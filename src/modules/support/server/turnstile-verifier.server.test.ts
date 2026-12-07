import { afterEach, describe, expect, it, vi } from "vitest";

process.env.DATABASE_URL = "postgres://test@127.0.0.1:9/test";
process.env.STORAGE_DIR = "storage-test";
process.env.WHISPER_URL = "http://127.0.0.1:9";
process.env.WHISPER_MODEL = "test-model";
// Cloudflare's testing keys, so the answer's hostname is not checked.
process.env.TURNSTILE_SITE_KEY = "1x00000000000000000000AA";
process.env.TURNSTILE_SECRET_KEY = "1x0000000000000000000000000000000AA";

const { verifyTurnstileToken } = await import("#/modules/support/server/turnstile-verifier.server");
const { logger } = await import("#/shared/server/logger.server");

const HTTP_OK = 200;
const HTTP_BAD_GATEWAY = 502;
const TOKEN = "solved-token";

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

function answerWith(response: Response): void {
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => response),
    );
}

describe("verifyTurnstileToken", () => {
    it("accepts a token Cloudflare confirms", async () => {
        answerWith(new Response(JSON.stringify({ success: true }), { status: HTTP_OK }));

        expect(await verifyTurnstileToken(TOKEN)).toBe(true);
    });

    it("refuses the token when Cloudflare answers with an error page", async () => {
        answerWith(new Response("<html>Bad gateway</html>", { status: HTTP_BAD_GATEWAY }));

        expect(await verifyTurnstileToken(TOKEN)).toBe(false);
    });

    it("logs the status of an answer that is not OK", async () => {
        const warn = vi.spyOn(logger, "warn");
        answerWith(new Response(JSON.stringify({ success: true }), { status: HTTP_BAD_GATEWAY }));

        expect(await verifyTurnstileToken(TOKEN)).toBe(false);
        expect(warn).toHaveBeenCalledWith(
            { status: HTTP_BAD_GATEWAY },
            "Turnstile verification answered with an error",
        );
    });
});
