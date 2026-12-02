import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { GettingStartedChecklist } from "#/modules/shell/ui/components/getting-started-checklist";
import { WELCOME_LESSON } from "#/modules/shell/model/getting-started";
import { LessonPlayer } from "#/shared/ui/lesson-player";
import { useGettingStartedChecklist } from "#/modules/shell/ui/hooks/use-getting-started-checklist";
import { Button } from "#/shared/ui/button";

export function GettingStartedScreen(): ReactNode {
    const checklist = useGettingStartedChecklist();

    return (
        <div className="grid gap-8">
            <header className="grid max-w-2xl gap-2">
                <p className="text-xs font-bold tracking-eyebrow text-primary-ink uppercase">
                    Início
                </p>
                <h1 className="text-title font-extrabold tracking-[-0.02em] sm:text-4xl">
                    Boas-vindas ao Editor Oculto
                </h1>
                <p className="max-w-xl text-pretty text-muted-foreground">
                    Edite um vídeo em um formato viral ou transforme um vídeo longo em cortes.
                </p>
            </header>
            <div className="flex flex-wrap gap-3">
                <Button asChild size="lg">
                    <Link to="/formats">Explorar formatos</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                    <Link to="/clips-getting-started">Como fazer cortes</Link>
                </Button>
            </div>
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <LessonPlayer
                    lesson={WELCOME_LESSON}
                    onFinished={() => checklist.markDone("lesson")}
                />
                <GettingStartedChecklist
                    entries={checklist.entries}
                    doneCount={checklist.doneCount}
                    totalCount={checklist.totalCount}
                />
            </div>
        </div>
    );
}
