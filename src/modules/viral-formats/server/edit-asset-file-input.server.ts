import type { EditAssetKind } from "#/modules/viral-formats/model/edit-format-asset";

const ASSET_FORMATS: Record<EditAssetKind, string> = {
    image: "jpeg_pipe,png_pipe",
    video: "mov,matroska",
    audio: "mov,mp3,wav,ogg",
};

export function editAssetFileInput(inputPath: string, kind: EditAssetKind): Array<string> {
    return [
        "-protocol_whitelist",
        "file",
        "-format_whitelist",
        ASSET_FORMATS[kind],
        "-i",
        inputPath,
    ];
}
