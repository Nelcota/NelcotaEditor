import type { ReactNode } from "react";
import type { ChecklistStepId } from "#/modules/shell/model/getting-started";
import type { ChecklistEntry } from "#/modules/shell/ui/hooks/use-getting-started-checklist";
import { cn } from "#/shared/ui/cn";

interface SetupStepRailProps {
    entries: ReadonlyArray<ChecklistEntry>;
    shownId: ChecklistStepId | null;
    onShow: (stepId: ChecklistStepId) => void;
}

/** One segment per setup step: lime when done, ink for the step on screen. Each opens its step. */
export function SetupStepRail({ entries, shownId, onShow }: SetupStepRailProps): ReactNode {
    return (
        <ol className="grid grid-cols-4 gap-2" aria-label="Passos da configuração">
            {entries.map((entry, index) => (
                <li key={entry.id}>
                    <button
                        type="button"
                        onClick={() => onShow(entry.id)}
                        aria-current={entry.id === shownId || undefined}
                        className="group grid min-h-6 w-full gap-2 rounded-lg pt-1 pb-2 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99"
                    >
                        <span
                            className={cn(
                                "h-1.5 rounded-full bg-secondary transition-colors",
                                entry.isDone === true && "bg-primary-solid",
                                entry.id === shownId && entry.isDone === false && "bg-foreground",
                            )}
                        />
                        <span
                            className={cn(
                                "hidden text-xs font-semibold text-muted-foreground group-hover:text-foreground sm:block",
                                entry.id === shownId && "text-foreground",
                            )}
                        >
                            {index + 1}. {entry.title}
                        </span>
                        <span className="sr-only sm:hidden">
                            Passo {index + 1}: {entry.title}
                        </span>
                        {entry.isDone === true && <span className="sr-only"> (feito)</span>}
                    </button>
                </li>
            ))}
        </ol>
    );
}
