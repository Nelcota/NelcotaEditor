import { imageSize } from "image-size";
import type { EditAssetKind } from "#/modules/viral-formats/model/edit-format-asset";
import { UserFacingError } from "#/shared/server/user-facing-error";

interface AssetType {
    kind: EditAssetKind;
    extension: string;
}

const MAX_IMAGE_DIMENSION = 8_192;
const HEADER_BYTES = 128 * 1024;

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

export async function identifyEditAsset(file: File): Promise<AssetType> {
    const extension = file.name.split(".").at(-1)?.toLowerCase();
    const header = new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer());
    const signature = Buffer.from(header);

    if (
        (extension === "jpg" || extension === "jpeg" || extension === "png") &&
        isSafeImage(header)
    ) {
        return { kind: "image", extension };
    }

    return identifyTimedAsset(signature, extension);
}

function identifyTimedAsset(header: Buffer, extension: string | undefined): AssetType {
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

    throw new UserFacingError(
        "Arquivo inválido. Escolha uma imagem, um vídeo ou um áudio em um dos formatos indicados.",
    );
}

function hasMp3Header(header: Buffer): boolean {
    return (
        header.toString("ascii", 0, 3) === "ID3" ||
        (header[0] === 0xff && ((header[1] ?? 0) & 0xe0) === 0xe0)
    );
}
