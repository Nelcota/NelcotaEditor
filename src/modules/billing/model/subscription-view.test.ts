import { describe, expect, it } from "vitest";
import { findNextChargeDate } from "#/modules/billing/model/subscription-view";

describe("findNextChargeDate", () => {
    it("is the day the paid month ends, before the grace days", () => {
        const paidUntil = new Date("2026-12-13T12:00:00Z");
        const now = new Date("2026-12-01T12:00:00Z");

        expect(findNextChargeDate(paidUntil, now)).toEqual(new Date("2026-12-10T12:00:00Z"));
    });

    it("is today during the grace days, never a day that has passed", () => {
        const paidUntil = new Date("2026-12-13T12:00:00Z");
        const now = new Date("2026-12-11T12:00:00Z");

        expect(findNextChargeDate(paidUntil, now)).toEqual(now);
    });
});
