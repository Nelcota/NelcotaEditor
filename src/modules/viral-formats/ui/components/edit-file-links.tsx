import type { ReactNode } from "react";
import { toEditFileUrl } from "#/modules/viral-formats/model/edit-view";
import { DownloadLink } from "#/shared/ui/download-link";

/** A finished edit's file: played in a new tab or saved. */
export function EditFileLinks({ editId }: { editId: string }): ReactNode {
    const fileUrl = toEditFileUrl(editId);

    return (
        <>
            <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-sm text-sm font-semibold underline decoration-primary-ink/40 underline-offset-4 outline-none hover:decoration-primary-ink focus-visible:ring-4 focus-visible:ring-ring"
            >
                Assistir
            </a>
            <DownloadLink href={`${fileUrl}?download=1`} label="Baixar" emphasis="secondary" />
        </>
    );
}
