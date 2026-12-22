import { once } from "node:events";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import { afterEach, describe, expect, it, vi } from "vitest";
import { requestWithDeadline } from "#/shared/server/request-with-deadline.server";

const ENDPOINT = "https://example.invalid";
const TIMEOUT_MS = 10_000;

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("requestWithDeadline", () => {
    it("starts only when run and never repeats a failed mutation", async () => {
        const failure = new Error("Connection lost");
        const send = vi.fn().mockRejectedValue(failure);
        vi.stubGlobal("fetch", send);
        const request = requestWithDeadline(ENDPOINT, { method: "POST" }, TIMEOUT_MS);
        expect(send).not.toHaveBeenCalled();

        await expect(Effect.runPromise(request)).rejects.toBe(failure);
        expect(send).toHaveBeenCalledOnce();
    });

    it("aborts an in-flight fetch when its fiber is interrupted", async () => {
        const signals: Array<AbortSignal> = [];
        vi.stubGlobal("fetch", async (_url: string, options: RequestInit) => {
            const signal = options.signal;
            if (signal === undefined || signal === null) {
                throw new Error("Missing abort signal");
            }

            signals.push(signal);
            await once(signal, "abort");
            signal.throwIfAborted();
        });

        const fiber = Effect.runFork(requestWithDeadline(ENDPOINT, {}, TIMEOUT_MS));
        expect(signals[0]?.aborted).toBe(false);
        await Effect.runPromise(Fiber.interrupt(fiber));
        expect(signals[0]?.aborted).toBe(true);
    });

    it("rejects a missing deadline before starting a request", () => {
        expect(() => requestWithDeadline(ENDPOINT, {}, 0)).toThrow(RangeError);
    });
});
