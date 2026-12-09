import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { EditWorkspace } from "#/modules/viral-formats/model/edit-session";
import { EditSessionStatusBadge } from "#/modules/viral-formats/ui/components/edit-session-status-badge";
import { buttonVariants } from "#/shared/ui/button";
import { formatDate } from "#/shared/ui/format";
import { pluralize } from "#/shared/ui/pluralize";

export function SessionBatchHistory({ workspace }: { workspace: EditWorkspace }): ReactNode {
    const { workspaceId, previousBatches } = workspace;

    if (previousBatches.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby="session-batch-history" className="grid gap-4">
            <h2 id="session-batch-history" className="text-lg font-bold">
                Outros lotes deste formato
            </h2>
            <ul className="grid gap-2">
                {previousBatches.map(({ id, title, videoCount, stage, createdAt }) => (
                    <li key={id}>
                        <Link
                            to="/edits/$sessionId"
                            params={{ sessionId: workspaceId }}
                            search={{ batch: id }}
                            className={buttonVariants({
                                variant: "outline",
                                className:
                                    "h-auto min-h-11 w-full flex-wrap justify-start px-4 py-2 whitespace-normal",
                            })}
                        >
                            {title}
                            <span className="text-xs text-muted-foreground">
                                {videoCount} {pluralize(videoCount, "vídeo", "vídeos")} ·{" "}
                                {formatDate(createdAt)}
                            </span>
                            <EditSessionStatusBadge stage={stage} />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
