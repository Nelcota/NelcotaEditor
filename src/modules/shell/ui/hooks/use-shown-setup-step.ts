import { useState } from "react";
import type { ChecklistStepId } from "#/modules/shell/model/getting-started";
import type { ChecklistEntry } from "#/modules/shell/ui/hooks/use-getting-started-checklist";

interface ShownSetupStep {
    /** The step on screen; undefined once every step is done and none was picked. */
    shown: ChecklistEntry | undefined;
    show: (stepId: ChecklistStepId) => void;
    finish: (entry: ChecklistEntry) => void;
}

/** Shows the first unfinished step, or the one the person picked, and moves on as each is done. */
export function useShownSetupStep(entries: ReadonlyArray<ChecklistEntry>): ShownSetupStep {
    const [pickedId, setPickedId] = useState<ChecklistStepId | null>(null);
    const firstOpen = entries.find((entry) => entry.isDone === false);
    const shown = entries.find((entry) => entry.id === pickedId) ?? firstOpen;

    function finish(entry: ChecklistEntry): void {
        if (entry.isDone === false) {
            entry.toggle();
        }

        const nextOpen = entries.find((other) => other.isDone === false && other.id !== entry.id);
        setPickedId(nextOpen?.id ?? null);
    }

    return { shown, show: setPickedId, finish };
}
