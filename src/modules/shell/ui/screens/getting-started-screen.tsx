import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SetupComplete } from "#/modules/shell/ui/components/setup-complete";
import { SetupStepCard } from "#/modules/shell/ui/components/setup-step-card";
import { SetupStepRail } from "#/modules/shell/ui/components/setup-step-rail";
import { useGettingStartedChecklist } from "#/modules/shell/ui/hooks/use-getting-started-checklist";
import { useShownSetupStep } from "#/modules/shell/ui/hooks/use-shown-setup-step";
import { textLinkClass } from "#/shared/ui/button";
import { ScreenTitle } from "#/shared/ui/screen-title";

export function GettingStartedScreen(): ReactNode {
    const checklist = useGettingStartedChecklist();
    const entries = checklist.entries;
    const { shown, show, finish } = useShownSetupStep(entries);

    return (
        <div className="grid max-w-4xl gap-8">
            <header className="grid gap-2">
                <ScreenTitle eyebrow="Início" title="Falta pouco para sua primeira edição" />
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
            <p className="flex flex-wrap items-baseline gap-x-1 gap-y-1 text-meta text-muted-foreground">
                <span>Já tem tudo configurado?</span>
                <Link to="/formats" className={textLinkClass}>
                    Ir para os formatos
                </Link>
                <span>ou</span>
                <Link to="/clips-getting-started" className={textLinkClass}>
                    fazer cortes
                </Link>
            </p>
        </div>
    );
}
