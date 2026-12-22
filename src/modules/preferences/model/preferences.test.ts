import { describe, expect, it } from "vitest";
import { preferencesChangeSchema } from "#/modules/preferences/model/preferences";

describe("preferencesChangeSchema", () => {
    it("rejects an empty patch even when it has keys", () => {
        for (const patch of [{}, { defaultClipCount: undefined }, { unknown: true }]) {
            expect(preferencesChangeSchema.safeParse(patch).success).toBe(false);
        }
    });

    it("keeps automatic detection and omits absent fields", () => {
        const result = preferencesChangeSchema.safeParse({
            transcriptionLanguage: "",
            defaultClipCount: undefined,
        });
        expect(result.success).toBe(true);
        expect(result.data).toStrictEqual({ transcriptionLanguage: "" });
    });

    it("rejects null and non-finite clip counts", () => {
        for (const count of [null, Number.NaN, Number.POSITIVE_INFINITY, 0]) {
            expect(preferencesChangeSchema.safeParse({ defaultClipCount: count }).success).toBe(
                false,
            );
        }
    });
});
