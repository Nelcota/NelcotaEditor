const EBML_HEADER = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]);
// EBML DocType (0x4282), its encoded length and the exact container name.
const EBML_DOCUMENT_TYPES = {
    webm: Buffer.from("4282847765626d", "hex"),
    mkv: Buffer.from("4282886d6174726f736b61", "hex"),
};
const ATOM_HEADER_BYTES = 8;
const BRAND_BYTES = 4;
const QUICKTIME_ATOMS = new Set(["moov", "mdat", "wide", "free", "skip"]);
const NON_VIDEO_BRANDS = new Set([
    "M4A ",
    "M4B ",
    "M4P ",
    "avif",
    "avis",
    "heic",
    "heix",
    "mif1",
    "msf1",
]);
const MIN_HEADER_BYTES = 16;
export const VIDEO_HEADER_BYTES = 4096;

// This is a bounded container check. The worker still probes the streams before processing.
export function matchesVideoHeader(bytes: Uint8Array, extension: string): boolean {
    if (bytes.byteLength < MIN_HEADER_BYTES) {
        return false;
    }

    const header = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (extension === "avi") {
        return (
            header.toString("latin1", 0, 4) === "RIFF" &&
            header.toString("latin1", 8, 12) === "AVI "
        );
    }

    if (extension === "webm" || extension === "mkv") {
        return (
            header.subarray(0, EBML_HEADER.length).equals(EBML_HEADER) &&
            header.includes(EBML_DOCUMENT_TYPES[extension], EBML_HEADER.length)
        );
    }

    const atom = header.toString("latin1", 4, 8);
    const boxSize = header.readUInt32BE(0);
    if (extension === "mov" && QUICKTIME_ATOMS.has(atom)) {
        return boxSize >= ATOM_HEADER_BYTES || boxSize === 1 || (boxSize === 0 && atom === "mdat");
    }

    if (extension !== "mov" && extension !== "mp4" && extension !== "m4v") {
        return false;
    }

    const brand = header.toString("latin1", 8, 12);
    return (
        atom === "ftyp" &&
        boxSize >= MIN_HEADER_BYTES &&
        boxSize % BRAND_BYTES === 0 &&
        boxSize <= header.length &&
        /^[\x20-\x7e]{4}$/u.test(brand) &&
        NON_VIDEO_BRANDS.has(brand) === false
    );
}
