import CheckIcon from "~icons/lucide/check";
import ExternalLinkIcon from "~icons/lucide/external-link";
import { useId } from "react";
import type { ReactNode } from "react";
import { WELCOME_LESSON } from "#/modules/shell/model/getting-started";
import type { ClaudeLink } from "#/modules/shell/model/getting-started";
import type { ChecklistEntry } from "#/modules/shell/ui/hooks/use-getting-started-checklist";
import { Button } from "#/shared/ui/button";
import { ClaudeLogo } from "#/shared/ui/claude-logo";
import { LessonPlayer } from "#/shared/ui/lesson-player";

const STEP_ENTRANCE =
    "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-3 motion-safe:duration-200 motion-safe:ease-out";

/** A step done on claude.ai leads with that link; the lesson leads with marking it done. */
function toDoneButtonVariant(link: ClaudeLink | null): "default" | "outline" {
    if (link === null) {
        return "default";
    }

    return "outline";
}

function ClaudeStepLink({ link }: { link: ClaudeLink }): ReactNode {
    return (
        <Button asChild size="lg">
            <a href={link.href} target="_blank" rel="noopener noreferrer">
                <ClaudeLogo className="size-5" />
                {link.label}
                <ExternalLinkIcon aria-hidden="true" />
                <span className="sr-only"> (abre em nova aba)</span>
            </a>
        </Button>
    );
}

interface SetupStepCardProps {
    entry: ChecklistEntry;
    position: string;
    onDone: () => void;
}

export function SetupStepCard({ entry, position, onDone }: SetupStepCardProps): ReactNode {
    const headingId = useId();
    const link = entry.link;

    return (
        <section
            aria-labelledby={headingId}
            className={`grid grid-cols-1 gap-6 rounded-2xl border border-card-border bg-card p-4 sm:p-6 ${STEP_ENTRANCE}`}
        >
            <div className="grid max-w-xl gap-2">
                <p className="text-xs font-bold tracking-eyebrow text-primary-ink uppercase">
                    {position}
                </p>
                <h2 id={headingId} className="text-title font-extrabold tracking-tight">
                    {entry.title}
                </h2>
                <p className="text-pretty text-muted-foreground">{entry.description}</p>
            </div>
            {link === null && (
                <div className="max-w-2xl">
                    <LessonPlayer lesson={WELCOME_LESSON} onFinished={onDone} />
                </div>
            )}
            <div className="flex flex-wrap gap-3">
                {link !== null && <ClaudeStepLink link={link} />}
                <Button
                    type="button"
                    size="lg"
                    variant={toDoneButtonVariant(link)}
                    onClick={onDone}
                >
                    <CheckIcon aria-hidden="true" />
                    <span className="min-w-0 text-balance">
                        {entry.isDone === true && "Feito, ir para o próximo"}
                        {entry.isDone === false && "Já fiz este passo"}
                    </span>
                </Button>
            </div>
        </section>
    );
}
