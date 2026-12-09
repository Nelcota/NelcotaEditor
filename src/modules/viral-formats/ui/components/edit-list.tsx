import type { ReactNode } from "react";
import { toFormatName } from "#/modules/viral-formats/model/edit-session";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import { EditFileLinks } from "#/modules/viral-formats/ui/components/edit-file-links";
import { EditStatusBadge } from "#/modules/viral-formats/ui/components/edit-status-badge";
import { formatDateTime } from "#/shared/ui/format";

function EditRow({ edit }: { edit: EditView }): ReactNode {
    return (
        <li className="grid gap-3 rounded-2xl border border-card-border bg-card p-4 sm:p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="grid min-w-0 gap-1">
                <p className="font-bold [overflow-wrap:anywhere]">{edit.title}</p>
                <p className="text-meta text-muted-foreground">
                    {toFormatName(edit.format)} · {formatDateTime(edit.createdAt)}
                </p>
                {edit.errorMessage !== null && (
                    <p className="text-meta text-destructive">{edit.errorMessage}</p>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <EditStatusBadge status={edit.status} />
                {edit.status === "done" && <EditFileLinks editId={edit.id} />}
            </div>
        </li>
    );
}

/** The person's edits, newest first, each with its state and, once done, the file. */
export function EditList({ edits }: { edits: ReadonlyArray<EditView> }): ReactNode {
    return (
        <ul className="grid gap-3">
            {edits.map((edit) => (
                <EditRow key={edit.id} edit={edit} />
            ))}
        </ul>
    );
}
