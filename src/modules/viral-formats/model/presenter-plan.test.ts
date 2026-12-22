import { describe, expect, it } from "vitest";
import { findTakeTimingIssue } from "#/modules/viral-formats/model/presenter-plan";

describe("findTakeTimingIssue", () => {
    it("requires a usable source duration", () => {
        for (const duration of [null, 0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
            expect(findTakeTimingIssue([{ start: 0, end: 1 }], duration)).toMatch(/duration/u);
        }
    });

    it("rejects missing, reversed or invalid ranges", () => {
        expect(findTakeTimingIssue([], 10)).toMatch(/at least one/u);
        for (const take of [
            { start: 3, end: 2 },
            { start: 2, end: 2 },
            { start: -1, end: 1 },
            { start: Number.NaN, end: 1 },
            { start: 1, end: Number.POSITIVE_INFINITY },
        ]) {
            expect(findTakeTimingIssue([take], 10)).toMatch(/start/u);
        }
    });

    it("allows rounding at the end only for takes with source frames", () => {
        expect(findTakeTimingIssue([{ start: 9, end: 10.05 }], 10)).toBeNull();
        expect(findTakeTimingIssue([{ start: 9, end: 10.051 }], 10)).toMatch(/after/u);
        expect(findTakeTimingIssue([{ start: 10, end: 10.01 }], 10)).toMatch(/after/u);
    });
});
