import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { MessageAuthorKind } from "#/modules/support/model/support-ticket";
import type { CustomerTicketRow } from "#/modules/support/model/support-views";
import { formatTicketNumber } from "#/modules/support/model/ticket-display";
import { TicketTopicIcon } from "#/modules/support/ui/components/ticket-topic-icon";
import { formatShortDate } from "#/shared/ui/format";

const AUTHOR_PREFIXES: Readonly<Record<MessageAuthorKind, string>> = {
    customer: "Você",
    staff: "Suporte",
};

function LastMessageLine({ ticket }: { ticket: CustomerTicketRow }): ReactNode {
    const authorKind = ticket.lastMessageAuthorKind;
    const preview = ticket.lastMessagePreview;

    if (authorKind === null || preview === null) {
        return null;
    }

    return (
        <span className="block text-meta wrap-anywhere text-muted-foreground">
            {AUTHOR_PREFIXES[authorKind]}: {preview}
        </span>
    );
}

/** One conversation in the inbox; the open one is marked by the link's active state. */
export function ConversationListRow({ ticket }: { ticket: CustomerTicketRow }): ReactNode {
    return (
        <li>
            <Link
                to="/support/$ticketId"
                params={{ ticketId: ticket.id }}
                className="grid grid-cols-1 gap-1 rounded-xl px-3 py-3 outline-none transition-[background-color,scale] hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99 data-[status=active]:bg-accent"
            >
                <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 text-sm wrap-anywhere font-semibold">
                        {ticket.subject}
                    </span>
                    {ticket.hasUnreadReply === true && (
                        <span className="size-2 shrink-0 rounded-full bg-primary">
                            <span className="sr-only">Resposta nova</span>
                        </span>
                    )}
                </span>
                <LastMessageLine ticket={ticket} />
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                    <TicketTopicIcon topic={ticket.topic} className="size-4" />
                    {formatTicketNumber(ticket.number)} · {formatShortDate(ticket.lastMessageAt)}
                </span>
            </Link>
        </li>
    );
}
