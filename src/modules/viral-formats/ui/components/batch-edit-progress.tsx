import type { ReactNode } from "react";
import type { BatchEditCounts } from "#/modules/viral-formats/model/count-batch-edits";
import { pluralize } from "#/shared/ui/pluralize";

function describeOthers(counts: BatchEditCounts): string {
    const parts: Array<string> = [];

    if (counts.working > 0) {
        parts.push(`${String(counts.working)} editando`);
    }

    if (counts.failed > 0) {
        parts.push(`${String(counts.failed)} com erro`);
    }

    return parts.join(" · ");
}

function ProgressSegment({ count, className }: { count: number; className: string }): ReactNode {
    if (count === 0) {
        return null;
    }

    return <span className={`h-1.5 rounded-full ${className}`} style={{ flexGrow: count }} />;
}

/** The text says every count, so the coloured bar beside it only repeats it for the eye. */
export function BatchEditProgress({ counts }: { counts: BatchEditCounts }): ReactNode {
    const { total, done, working, failed } = counts;

    if (total === 0) {
        return null;
    }

    const waiting = total - done - working - failed;
    const others = describeOthers(counts);

    return (
        <div className="grid gap-2">
            <p
                role="status"
                className="flex flex-wrap justify-between gap-x-3 text-meta tabular-nums"
            >
                <span>
                    {done} de {total} {pluralize(total, "pronta", "prontas")}
                </span>
                {others.length > 0 && <span className="text-muted-foreground">{others}</span>}
            </p>
            <div aria-hidden="true" className="flex gap-1">
                <ProgressSegment count={done} className="bg-success" />
                <ProgressSegment count={working} className="bg-primary" />
                <ProgressSegment count={failed} className="bg-destructive" />
                <ProgressSegment count={waiting} className="bg-secondary" />
            </div>
        </div>
    );
}
