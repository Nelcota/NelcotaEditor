import { imageSize } from "image-size";
import type { EditAssetKind } from "#/modules/viral-formats/model/edit-format-asset";
import { UserFacingError } from "#/shared/server/user-facing-error";

interface AssetType {
    kind: EditAssetKind;
    extension: string;
}

const MAX_IMAGE_DIMENSION = 8_192;
/** Enough of the file to read an image's size or a media container's signature. */
export const EDIT_ASSET_HEADER_BYTES = 128 * 1024;
const INVALID_ASSET_MESSAGE =
    "Arquivo inválido. Escolha uma imagem, um vídeo ou um áudio em um dos formatos indicados.";
const ALLOWED_EXTENSIONS = new Set([
    "jpg",
    "jpeg",
    "png",
    "mp4",
    "mov",
    "m4a",
    "mp3",
    "wav",
    "ogg",
    "opus",
    "webm",
]);

/**
 * The stored file keeps the extension the person's file has, lowercased, when it is one the
 * picker offers; anything else is refused before a byte is stored.
 */
export function readEditAssetExtension(fileName: string): string {
    const extension = fileName.split(".").at(-1)?.toLowerCase();

    if (extension === undefined || ALLOWED_EXTENSIONS.has(extension) === false) {
        throw new UserFacingError(INVALID_ASSET_MESSAGE);
    }

    return extension;
}

function isSafeImage(header: Uint8Array): boolean {
    try {
        const { type, width, height } = imageSize(header);
        return (
            (type === "jpg" || type === "png") &&
            width <= MAX_IMAGE_DIMENSION &&
            height <= MAX_IMAGE_DIMENSION
        );
    } catch {
        return false;
    }
}

/** The real file type, from its first bytes; the extension must agree with it. */
export function identifyEditAssetHeader(header: Uint8Array, fileName: string): AssetType {
    const extension = readEditAssetExtension(fileName);

    if (
        (extension === "jpg" || extension === "jpeg" || extension === "png") &&
        isSafeImage(header)
    ) {
        return { kind: "image", extension };
    }

    return identifyTimedAsset(Buffer.from(header), extension);
}

export async function identifyEditAsset(file: File): Promise<AssetType> {
    const header = new Uint8Array(await file.slice(0, EDIT_ASSET_HEADER_BYTES).arrayBuffer());

    return identifyEditAssetHeader(header, file.name);
}

function identifyTimedAsset(header: Buffer, extension: string): AssetType {
    const firstBox = header.toString("ascii", 4, 8);

    if (
        firstBox === "ftyp" &&
        (extension === "mp4" || extension === "mov" || extension === "m4a")
    ) {
        if (extension === "m4a") {
            return { kind: "audio", extension };
        }

        return { kind: "video", extension };
    }

    if (
        extension === "webm" &&
        header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
    ) {
        return { kind: "video", extension };
    }

    if (
        (extension === "ogg" || extension === "opus") &&
        header.toString("ascii", 0, 4) === "OggS"
    ) {
        return { kind: "audio", extension };
    }

    if (
        extension === "wav" &&
        header.toString("ascii", 0, 4) === "RIFF" &&
        header.toString("ascii", 8, 12) === "WAVE"
    ) {
        return { kind: "audio", extension };
    }

    if (extension === "mp3" && hasMp3Header(header)) {
        return { kind: "audio", extension };
    }

    throw new UserFacingError(INVALID_ASSET_MESSAGE);
}

function hasMp3Header(header: Buffer): boolean {
    return (
        header.toString("ascii", 0, 3) === "ID3" ||
        (header[0] === 0xff && ((header[1] ?? 0) & 0xe0) === 0xe0)
    );
}
