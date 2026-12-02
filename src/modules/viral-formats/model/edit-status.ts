export const EDIT_STATUSES = ["queued", "rendering", "done", "failed"] as const;

export type EditStatus = (typeof EDIT_STATUSES)[number];

export const EDIT_STATUS_LABELS: Readonly<Record<EditStatus, string>> = {
    queued: "Na fila",
    rendering: "Editando",
    done: "Pronta",
    failed: "Não deu certo",
};

export const EDIT_FORMATS = [
    "split-screen",
    "this-or-that",
    "generic",
    "hacking",
    "ranking",
    "dynamic-captions",
    "yap",
] as const;

export type EditFormat = (typeof EDIT_FORMATS)[number];

/** Formats the Editor Oculto worker can render. */
export function isEditFormat(format: string): format is EditFormat {
    return EDIT_FORMATS.some((editFormat) => editFormat === format);
}
