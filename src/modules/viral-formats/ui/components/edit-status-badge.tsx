import type { ReactNode } from "react";
import { EDIT_STATUS_LABELS } from "#/modules/viral-formats/model/edit-status";
import type { EditStatus } from "#/modules/viral-formats/model/edit-status";
import { StatusBadge } from "#/shared/ui/status-badge";
import type { StatusTone } from "#/shared/ui/status-badge";

const STATUS_TONES: Readonly<Record<EditStatus, StatusTone>> = {
    queued: "waiting",
    rendering: "working",
    done: "success",
    failed: "danger",
};

export function EditStatusBadge({ status }: { status: EditStatus }): ReactNode {
    return <StatusBadge tone={STATUS_TONES[status]} label={EDIT_STATUS_LABELS[status]} />;
}
