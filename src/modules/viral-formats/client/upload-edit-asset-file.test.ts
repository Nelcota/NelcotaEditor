import { afterEach, describe, expect, it, vi } from "vitest";
import {
    EditAssetUploadError,
    uploadEditAssetFile,
} from "#/modules/viral-formats/client/upload-edit-asset-file";
import {
    confirmMyEditAssetUpload,
    startMyEditAssetUpload,
    uploadMyEditAsset,
} from "#/modules/viral-formats/server/edit-format-asset-functions";

// Server functions are the network calls; outside the app's build they load the server's
// environment.
vi.mock("#/modules/viral-formats/server/edit-format-asset-functions", () => ({
    startMyEditAssetUpload: vi.fn(),
    confirmMyEditAssetUpload: vi.fn(),
    uploadMyEditAsset: vi.fn(),
}));

const ASSET_ID = "0199a000-0000-7000-8000-000000000001";
const UPLOAD_URL = "https://storage.example.com/format-assets/a?signature=1";

function pngFile(): File {
    return new File([new Uint8Array([137, 80, 78, 71])], "logo.png", { type: "image/png" });
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe("uploadEditAssetFile", () => {
    it("puts the file into storage and then confirms it", async () => {
        const fetchMock = vi.fn(async () => new Response(null, { status: 200 }));
        vi.stubGlobal("fetch", fetchMock);
        vi.mocked(startMyEditAssetUpload).mockResolvedValue({
            assetId: ASSET_ID,
            uploadUrl: UPLOAD_URL,
            uploadHeaders: { "If-None-Match": "*" },
        });

        await uploadEditAssetFile(pngFile(), "split-screen");

        expect(fetchMock).toHaveBeenCalledWith(
            UPLOAD_URL,
            expect.objectContaining({ method: "PUT", headers: { "If-None-Match": "*" } }),
        );
        expect(confirmMyEditAssetUpload).toHaveBeenCalledWith({
            data: { format: "split-screen", assetId: ASSET_ID, fileName: "logo.png" },
        });
        expect(uploadMyEditAsset).not.toHaveBeenCalled();
    });

    it("sends the file through the app when storage takes no direct uploads", async () => {
        vi.mocked(startMyEditAssetUpload).mockResolvedValue({
            assetId: ASSET_ID,
            uploadUrl: null,
            uploadHeaders: {},
        });

        await uploadEditAssetFile(pngFile(), "split-screen");

        expect(uploadMyEditAsset).toHaveBeenCalledTimes(1);
        expect(confirmMyEditAssetUpload).not.toHaveBeenCalled();
    });

    it("does not confirm a file storage refused", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => new Response("<Error/>", { status: 403 })),
        );
        vi.mocked(startMyEditAssetUpload).mockResolvedValue({
            assetId: ASSET_ID,
            uploadUrl: UPLOAD_URL,
            uploadHeaders: {},
        });

        await expect(uploadEditAssetFile(pngFile(), "split-screen")).rejects.toThrow(
            EditAssetUploadError,
        );
        expect(confirmMyEditAssetUpload).not.toHaveBeenCalled();
    });

    it("refuses an empty file before asking the server", async () => {
        const emptyFile = new File([], "empty.png");

        await expect(uploadEditAssetFile(emptyFile, "split-screen")).rejects.toThrow(
            EditAssetUploadError,
        );
        expect(startMyEditAssetUpload).not.toHaveBeenCalled();
    });
});
