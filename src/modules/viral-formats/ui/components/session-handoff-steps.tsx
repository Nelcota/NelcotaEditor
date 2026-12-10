import type { ReactNode } from "react";

const HANDOFF_STEPS = [
    { id: "copy", label: "Copie o pedido abaixo." },
    { id: "send", label: "Envie na conversa deste formato no seu editor." },
    { id: "wait", label: "As edições aparecem nesta página." },
] as const;

export function SessionHandoffSteps(): ReactNode {
    return (
        <ol className="grid gap-2.5 text-sm">
            {HANDOFF_STEPS.map((step, position) => (
                <li key={step.id} className="flex items-center gap-2.5">
                    <span
                        aria-hidden="true"
                        className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold tabular-nums"
                    >
                        {position + 1}
                    </span>
                    <span className="text-pretty">{step.label}</span>
                </li>
            ))}
        </ol>
    );
}
