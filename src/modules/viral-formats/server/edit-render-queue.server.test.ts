import type { Db as JobDatabase } from "pg-boss";
import { describe, expect, it } from "vitest";
import {
    RENDER_EDIT_WORK_OPTIONS,
    buildEditRenderSendOptions,
} from "#/modules/viral-formats/server/edit-render-queue.server";

const JOB_DATABASE: JobDatabase = { executeSql: async () => ({ rows: [] }) };
const EDIT_ID = "0194f0c4-1d3e-7c6a-9f00-4c3a1b2d5e6f";

describe("buildEditRenderSendOptions", () => {
    it("groups the job by its owner, so one person's batch renders one edit at a time", () => {
        const options = buildEditRenderSendOptions(
            { editId: EDIT_ID, userId: "user-1", attempt: 2 },
            JOB_DATABASE,
        );

        expect(options.group).toEqual({ id: "user-1" });
        expect(options.singletonKey).toBe(`${EDIT_ID}:2`);
        expect(options.db).toBe(JOB_DATABASE);
    });

    it("counts a request without an attempt as the first one", () => {
        const options = buildEditRenderSendOptions(
            { editId: EDIT_ID, userId: "user-1" },
            JOB_DATABASE,
        );

        expect(options.singletonKey).toBe(`${EDIT_ID}:1`);
    });

    it("refuses a render without an owner, which would skip the per-person limit", () => {
        expect(() =>
            buildEditRenderSendOptions({ editId: EDIT_ID, userId: " " }, JOB_DATABASE),
        ).toThrow(RangeError);
    });
});

describe("RENDER_EDIT_WORK_OPTIONS", () => {
    it("runs two renders per worker and one per person", () => {
        expect(RENDER_EDIT_WORK_OPTIONS).toEqual({ localConcurrency: 2, groupConcurrency: 1 });
    });
});
