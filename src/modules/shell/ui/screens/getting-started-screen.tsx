import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SetupComplete } from "#/modules/shell/ui/components/setup-complete";
import { SetupStepCard } from "#/modules/shell/ui/components/setup-step-card";
import { SetupStepRail } from "#/modules/shell/ui/components/setup-step-rail";
import { useGettingStartedChecklist } from "#/modules/shell/ui/hooks/use-getting-started-checklist";
import { useShownSetupStep } from "#/modules/shell/ui/hooks/use-shown-setup-step";

const INLINE_LINK_CLASS =
    "rounded-sm font-semibold text-primary-ink outline-none hover:underline focus-visible:ring-4 focus-visible:ring-ring";

export function GettingStartedScreen(): ReactNode {
    const checklist = useGettingStartedChecklist();
    const entries = checklist.entries;
    const { shown, show, finish } = useShownSetupStep(entries);

    return (
        <div className="grid max-w-4xl gap-8">
            <header className="grid gap-2">
                <p className="text-xs font-bold tracking-eyebrow text-primary-ink uppercase">
                    Início
                </p>
                <h1 className="text-title font-extrabold tracking-[-0.02em] sm:text-4xl">
                    Falta pouco para sua primeira edição
                </h1>
            </header>
            <SetupStepRail entries={entries} shownId={shown?.id ?? null} onShow={show} />
            {shown === undefined && <SetupComplete />}
            {shown !== undefined && (
                <SetupStepCard
                    key={shown.id}
                    entry={shown}
                    position={`Passo ${entries.indexOf(shown) + 1} de ${checklist.totalCount}`}
                    onDone={() => finish(shown)}
                />
            )}
            <p className="text-meta text-muted-foreground">
                Já tem tudo configurado?{" "}
                <Link to="/formats" className={INLINE_LINK_CLASS}>
                    Ir para os formatos
                </Link>{" "}
                ou{" "}
                <Link to="/clips-getting-started" className={INLINE_LINK_CLASS}>
                    fazer cortes
                </Link>
                .
            </p>
        </div>
    );
}
