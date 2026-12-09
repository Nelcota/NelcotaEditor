import type { ReactNode } from "react";
import type { TicketStatus } from "#/modules/support/model/support-ticket";
import { describeTicketStatus } from "#/modules/support/model/ticket-display";
import { StatusBadge } from "#/shared/ui/status-badge";

export function TicketStatusPill({ status }: { status: TicketStatus }): ReactNode {
    const { tone, label } = describeTicketStatus(status);

    return <StatusBadge tone={tone} label={label} />;
}
