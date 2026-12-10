import { describe, expect, it } from "vitest";
import { editTitleSchema } from "#/modules/viral-formats/model/edit-commands";
import { MAX_EDIT_TITLE_LENGTH } from "#/modules/viral-formats/model/presenter-plan";

const EMOJI = String.fromCodePoint(0x1f600);

describe("editTitleSchema", () => {
    it("trims the name", () => {
        expect(editTitleSchema.parse("  Corte final  ")).toBe("Corte final");
    });

    it("rejects a blank name", () => {
        expect(editTitleSchema.safeParse("   ").success).toBe(false);
    });

    it("counts an emoji as one character, like the database", () => {
        const atLimit = EMOJI.repeat(MAX_EDIT_TITLE_LENGTH);

        expect(editTitleSchema.safeParse(atLimit).success).toBe(true);
        expect(editTitleSchema.safeParse(`${atLimit}a`).success).toBe(false);
    });
});
