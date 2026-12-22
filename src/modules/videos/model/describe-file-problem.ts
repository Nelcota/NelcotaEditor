import {
    ALLOWED_VIDEO_EXTENSIONS,
    MAX_UPLOAD_BYTES,
} from "#/modules/video-records/model/upload-limits";

export const UNSUPPORTED_VIDEO_MESSAGE =
    "Formato não suportado. Use MP4, MOV, MKV, WEBM, AVI ou M4V.";

export function findVideoExtension(fileName: string): string | null {
    const name = fileName.trim().toLowerCase();
    return (
        ALLOWED_VIDEO_EXTENSIONS.find(
            (extension) => name.length > extension.length && name.endsWith(extension),
        ) ?? null
    );
}

/** Checked before uploading so a wrong file fails at once; the server checks again either way. */
export function describeFileProblem(file: Pick<File, "name" | "size">): string | null {
    const { name, size } = file;
    if (findVideoExtension(name) === null) {
        return UNSUPPORTED_VIDEO_MESSAGE;
    }

    if (Number.isSafeInteger(size) === false || size <= 0) {
        return "O arquivo escolhido está vazio. Escolha outro arquivo.";
    }

    if (size > MAX_UPLOAD_BYTES) {
        return "O arquivo passa de 5 GB. Escolha um arquivo menor.";
    }

    return null;
}
