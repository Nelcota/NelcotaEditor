import { describe, expect, it } from "vitest";
import {
    InvalidChartValueError,
    buildMonotonePath,
    buildValueTicks,
    pickLabelIndexes,
    toXPercent,
    toYPercent,
} from "#/modules/overview/model/chart-geometry";

describe("buildValueTicks", () => {
    it("rounds the top up to a whole step", () => {
        expect(buildValueTicks(7)).toEqual([0, 2, 4, 6, 8]);
    });

    it("keeps one step above zero when nothing happened", () => {
        expect(buildValueTicks(0)).toEqual([0, 1]);
    });

    it("uses steps of ten for larger counts", () => {
        expect(buildValueTicks(34)).toEqual([0, 10, 20, 30, 40]);
    });

    it("rejects a negative value", () => {
        expect(() => buildValueTicks(-1)).toThrow(InvalidChartValueError);
    });
});

describe("pickLabelIndexes", () => {
    it("labels every item when they fit", () => {
        expect(pickLabelIndexes(3, 5)).toEqual([0, 1, 2]);
    });

    it("spreads the labels at even steps from the first item", () => {
        expect(pickLabelIndexes(30, 5)).toEqual([0, 8, 16, 24]);
        expect(pickLabelIndexes(7, 5)).toEqual([0, 2, 4, 6]);
    });

    it("returns no labels for an empty list", () => {
        expect(pickLabelIndexes(0, 5)).toEqual([]);
    });
});

describe("toXPercent and toYPercent", () => {
    it("places a single day in the middle", () => {
        expect(toXPercent(0, 1)).toBe(50);
    });

    it("places the top value on the top edge and zero on the bottom", () => {
        expect(toYPercent(8, 8)).toBe(0);
        expect(toYPercent(0, 8)).toBe(100);
    });
});

describe("buildMonotonePath", () => {
    it("draws nothing without points", () => {
        expect(buildMonotonePath([])).toBe("");
    });

    it("draws a straight segment between two points", () => {
        const path = buildMonotonePath([
            { x: 0, y: 100 },
            { x: 30, y: 40 },
        ]);

        expect(path).toBe("M0,100 C10,80 20,60 30,40");
    });

    it("keeps a flat stretch flat instead of dipping below it", () => {
        const path = buildMonotonePath([
            { x: 0, y: 50 },
            { x: 50, y: 100 },
            { x: 100, y: 100 },
        ]);
        const controlYs = [...path.matchAll(/[\d.]+,([\d.]+)/g)].map((match) => Number(match[1]));

        expect(Math.max(...controlYs)).toBeLessThanOrEqual(100);
    });
});
