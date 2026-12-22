import { describe, expect, it } from "vitest";
import {
    identifyEditAssetHeader,
    readEditAssetExtension,
} from "#/modules/viral-formats/server/identify-edit-asset.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

/** The signature and IHDR chunk of a 1 x 1 PNG: enough for its size to be read. */
const PNG_HEADER = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89,
]);

describe("readEditAssetExtension", () => {
    it("keeps an offered extension in lowercase", () => {
        expect(readEditAssetExtension("Logo.PNG")).toBe("png");
    });

    it("refuses an extension the picker does not offer", () => {
        expect(() => readEditAssetExtension("script.html")).toThrow(UserFacingError);
    });
});

describe("identifyEditAssetHeader", () => {
    it("recognizes an image from its first bytes", () => {
        expect(identifyEditAssetHeader(PNG_HEADER, "logo.png")).toEqual({
            kind: "image",
            extension: "png",
        });
    });

    it("refuses bytes that do not match the file's extension", () => {
        const htmlBytes = new TextEncoder().encode("<html><script></script></html>");

        expect(() => identifyEditAssetHeader(htmlBytes, "logo.png")).toThrow(UserFacingError);
    });

    it("refuses an image served under a different type", () => {
        expect(() => identifyEditAssetHeader(PNG_HEADER, "logo.jpg")).toThrow(UserFacingError);
    });

    it("requires the extension separator and a filename", () => {
        for (const name of ["jpg", ".jpg", "  .png"]) {
            expect(() => readEditAssetExtension(name)).toThrow(UserFacingError);
        }
    });
});
