import { useId, useState } from "react";
import type { ReactNode } from "react";
import type { EditBatch } from "#/modules/viral-formats/model/edit-history";
import { EditBatchCard } from "#/modules/viral-formats/ui/components/edit-batch-card";
import { formatDate, formatDayLabel } from "#/shared/ui/format";

/** Consecutive batches of the same São Paulo day, keeping the newest-first order. */
function groupByDay(batches: ReadonlyArray<EditBatch>): Map<string, Array<EditBatch>> {
    const days = new Map<string, Array<EditBatch>>();

    for (const batch of batches) {
        const day = formatDate(batch.createdAt);
        const dayBatches = days.get(day) ?? [];
        dayBatches.push(batch);
        days.set(day, dayBatches);
    }

    return days;
}

function DaySection({ batches, now }: { batches: Array<EditBatch>; now: Date }): ReactNode {
    const headingId = useId();
    const firstBatch = batches[0];

    if (firstBatch === undefined) {
        return null;
    }

    return (
        <section aria-labelledby={headingId} className="grid gap-3">
            <h3 id={headingId} className="text-meta font-semibold text-muted-foreground">
                {formatDayLabel(firstBatch.createdAt, now)}
            </h3>
            <ul className="grid gap-3">
                {batches.map((batch) => (
                    <li key={batch.id}>
                        <EditBatchCard batch={batch} />
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** The batches by day, newest first, each holding the videos edited from it. */
export function EditBatchTimeline({ batches }: { batches: ReadonlyArray<EditBatch> }): ReactNode {
    // Read once, so a list that refreshes past midnight keeps its headings until the next visit.
    const [now] = useState(() => new Date());

    return (
        <div className="grid gap-6">
            {[...groupByDay(batches)].map(([day, dayBatches]) => (
                <DaySection key={day} batches={dayBatches} now={now} />
            ))}
        </div>
    );
}
