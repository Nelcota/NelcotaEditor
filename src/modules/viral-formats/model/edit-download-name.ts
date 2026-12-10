const MAX_DOWNLOAD_NAME_LENGTH = 80;
const FALLBACK_DOWNLOAD_NAME = "edicao";
// NFD splits "é" into "e" plus a combining accent; dropping the accents keeps the letters.
const COMBINING_MARKS = /[̀-ͯ]/g;
const UNSAFE_NAME_CHARACTERS = /[^a-zA-Z0-9 _-]/g;

/** Keeps only safe characters so the title can go in a Content-Disposition header or a zip. */
export function toDownloadName(title: string, extension: string): string {
    const safeName = title
        .normalize("NFD")
        .replace(COMBINING_MARKS, "")
        .replace(UNSAFE_NAME_CHARACTERS, "")
        .trim()
        .slice(0, MAX_DOWNLOAD_NAME_LENGTH);

    if (safeName.length === 0) {
        return `${FALLBACK_DOWNLOAD_NAME}${extension}`;
    }

    return `${safeName}${extension}`;
}

/** Edits of one batch often share a title; a zip keeps only one file per name, so number them. */
export function toUniqueDownloadNames(titles: ReadonlyArray<string>, extension: string): string[] {
    const namesSeen = new Map<string, number>();

    return titles.map((title) => {
        const name = toDownloadName(title, "");
        const timesSeen = (namesSeen.get(name) ?? 0) + 1;
        namesSeen.set(name, timesSeen);

        if (timesSeen === 1) {
            return `${name}${extension}`;
        }

        return `${name} (${String(timesSeen)})${extension}`;
    });
}
