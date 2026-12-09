import { describe, expect, it } from "vitest";
import { summarizeAdminOverview } from "#/modules/admin/server/admin-overview.server";

const START = Date.parse("2080-01-01T00:00:00Z");

describe("summarizeAdminOverview", () => {
    it("serves the same overview to every request within a minute, then computes it again", async () => {
        const [first, concurrent] = await Promise.all([
            summarizeAdminOverview(START),
            summarizeAdminOverview(START),
        ]);
        const cached = await summarizeAdminOverview(START + 59_000);
        const refreshed = await summarizeAdminOverview(START + 61_000);

        expect(concurrent).toBe(first);
        expect(cached).toBe(first);
        expect(refreshed).not.toBe(first);
        expect(refreshed.storageQuotaBytes).toBe(first.storageQuotaBytes);
    });
});
