import type { ReactNode } from "react";
import { toEditFileUrl } from "#/modules/viral-formats/model/edit-view";
import { textLinkClass } from "#/shared/ui/button";
import { DownloadLink } from "#/shared/ui/download-link";

/** A finished edit's file: played in a new tab or saved. */
export function EditFileLinks({ editId }: { editId: string }): ReactNode {
    const fileUrl = toEditFileUrl(editId);

    return (
        <>
            <a href={fileUrl} target="_blank" rel="noopener noreferrer" className={textLinkClass}>
                Assistir
            </a>
            <DownloadLink href={`${fileUrl}?download=1`} label="Baixar" emphasis="secondary" />
        </>
    );
}
