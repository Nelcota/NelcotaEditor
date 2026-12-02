import ChevronRightIcon from "~icons/lucide/chevron-right";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { EditWorkspaceSummary } from "#/modules/viral-formats/model/edit-session";
import { EditSessionStatusBadge } from "#/modules/viral-formats/ui/components/edit-session-status-badge";

export function EditSessionList({
    sessions,
}: {
    sessions: ReadonlyArray<EditWorkspaceSummary>;
}): ReactNode {
    return (
        <ul className="grid gap-3">
            {sessions.map((session) => (
                <li key={session.id}>
                    <Link
                        to="/edits/$sessionId"
                        params={{ sessionId: session.id }}
                        className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-card-border bg-card p-4 font-bold outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99"
                    >
                        <span className="grid gap-1.5 sm:flex sm:items-center sm:gap-3">
                            {session.title}
                            <EditSessionStatusBadge stage={session.stage} />
                        </span>
                        <ChevronRightIcon
                            aria-hidden="true"
                            className="size-4 text-muted-foreground"
                        />
                    </Link>
                </li>
            ))}
        </ul>
    );
}
