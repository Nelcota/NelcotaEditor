import { describe, expect, it } from "vitest";
import {
    toDownloadName,
    toUniqueDownloadNames,
} from "#/modules/viral-formats/model/edit-download-name";

describe("toDownloadName", () => {
    it("drops accents and characters a header cannot carry", () => {
        expect(toDownloadName('Edição "final"/01', ".mp4")).toBe("Edicao final01.mp4");
    });

    it("falls back to a generic name when nothing safe is left", () => {
        expect(toDownloadName("???", ".mp4")).toBe("edicao.mp4");
    });
});

describe("toUniqueDownloadNames", () => {
    it("numbers the repeats of a name and keeps the first as it is", () => {
        const names = toUniqueDownloadNames(["Café", "Cafe", "Loja", "Café"], ".mp4");

        expect(names).toEqual(["Cafe.mp4", "Cafe (2).mp4", "Loja.mp4", "Cafe (3).mp4"]);
    });
});
