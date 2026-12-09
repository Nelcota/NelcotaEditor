import assert from "node:assert/strict";
import { test } from "vitest";
import { ADMIN_POLLING_OPTIONS, pollFirstPageOnly } from "#/modules/admin/model/admin-polling";

const ONE_MINUTE_MILLISECONDS = 60 * 1000;

test("admin data polls once a minute", () => {
    assert.equal(ADMIN_POLLING_OPTIONS.refetchInterval, ONE_MINUTE_MILLISECONDS);
});

test("the support queue polls while it shows only its first page", () => {
    assert.equal(pollFirstPageOnly(1), ONE_MINUTE_MILLISECONDS);
});

test("the support queue stops polling once more pages are loaded", () => {
    assert.equal(pollFirstPageOnly(2), false);
});
