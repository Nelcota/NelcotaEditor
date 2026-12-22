import type { ReactNode } from "react";
import { EDIT_SESSION_STAGE_LABELS } from "#/modules/viral-formats/model/edit-session-stage";
import type { EditSessionStage } from "#/modules/viral-formats/model/edit-session-stage";
import { StatusBadge } from "#/shared/ui/status-badge";
import type { StatusTone } from "#/shared/ui/status-badge";

const STAGE_TONES: Readonly<Record<EditSessionStage, StatusTone>> = {
    draft: "waiting",
    preparing: "working",
    send: "waiting",
    received: "waiting",
    editing: "working",
    ready: "success",
    attention: "danger",
};

export function EditSessionStatusBadge({ stage }: { stage: EditSessionStage }): ReactNode {
    return <StatusBadge tone={STAGE_TONES[stage]} label={EDIT_SESSION_STAGE_LABELS[stage]} />;
}
