import { EventEmitter, once } from "node:events";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import { describe, expect, it } from "vitest";
import { poll } from "#/shared/server/poll.server";

describe("poll", () => {
    it("drains an in-flight write before returning from interruption", async () => {
        const events = new EventEmitter();
        const steps: Array<string> = [];
        const tick = Effect.promise(async () => {
            events.emit("started");
            await once(events, "complete");
            steps.push("saved");
        });

        const started = once(events, "started");
        const polling = Effect.runFork(poll(1, tick));
        await started;
        const stopping = Effect.runPromise(Fiber.interrupt(polling));
        events.emit("complete");
        await stopping;
        steps.push("stopped");
        expect(steps).toEqual(["saved", "stopped"]);
    });

    it("rejects a zero interval", () => {
        expect(() => poll(0, Effect.void)).toThrow(RangeError);
    });
});
