import ArrowLeftIcon from "~icons/lucide/arrow-left";
import ArrowRightIcon from "~icons/lucide/arrow-right";
import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { FORMAT_RECORDING_LESSONS } from "#/modules/viral-formats/model/format-recording-lessons";
import type { ViralFormat } from "#/modules/viral-formats/model/viral-formats";
import { ChooseFormatButton } from "#/modules/viral-formats/ui/components/choose-format-button";
import { FormatPreview } from "#/modules/viral-formats/ui/components/format-preview";
import { LessonStepProgress } from "#/modules/viral-formats/ui/components/lesson-step-progress";
import { Button } from "#/shared/ui/button";

interface GuidedFormatLessonProps {
    format: ViralFormat;
    isClaudeConnected: boolean;
}

/** One recording step at a time; the way to use the format comes after the last one. */
export function GuidedFormatLesson({
    format,
    isClaudeConnected,
}: GuidedFormatLessonProps): ReactNode {
    const headingId = useId();
    const steps = FORMAT_RECORDING_LESSONS[format.id];
    const [current, setCurrent] = useState(0);
    const isLastStep = current === steps.length - 1;
    const stepRef = useRef<HTMLDivElement>(null);

    // The button pressed may leave (Próximo passo on the last step), so focus moves to the step.
    function showStep(step: number): void {
        setCurrent(step);
        stepRef.current?.focus();
    }

    return (
        <article
            aria-labelledby={headingId}
            className="grid gap-6 rounded-2xl border border-card-border bg-card p-5 @3xl/lessons:grid-cols-[minmax(0,1fr)_13rem] @3xl/lessons:p-8"
        >
            <div className="grid content-between gap-6 @3xl/lessons:min-h-80">
                <div className="grid gap-5">
                    <header className="grid gap-1">
                        <h2 id={headingId} className="text-title font-extrabold tracking-tight">
                            {format.name}
                        </h2>
                        <p className="text-sm text-muted-foreground">{format.tagline}</p>
                    </header>
                    <LessonStepProgress current={current} total={steps.length} />
                    <div
                        ref={stepRef}
                        tabIndex={-1}
                        aria-live="polite"
                        className="rounded-sm outline-none"
                    >
                        <p
                            key={current}
                            className="max-w-xl text-lg leading-relaxed text-pretty motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-2 motion-safe:duration-200 motion-safe:ease-out"
                        >
                            {steps[current]}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-card-border pt-5">
                    {current > 0 && (
                        <Button
                            type="button"
                            variant="outline"
                            size="lg"
                            onClick={() => showStep(current - 1)}
                        >
                            <ArrowLeftIcon aria-hidden="true" className="size-4" />
                            Voltar
                        </Button>
                    )}
                    {isLastStep === false && (
                        <Button
                            type="button"
                            size="lg"
                            className="font-bold"
                            onClick={() => showStep(current + 1)}
                        >
                            Próximo passo
                            <ArrowRightIcon aria-hidden="true" className="size-4" />
                        </Button>
                    )}
                    {isLastStep && (
                        <ChooseFormatButton
                            format={format}
                            isClaudeConnected={isClaudeConnected}
                            label="Usar formato"
                        />
                    )}
                </div>
            </div>
            <div className="grid max-w-56 content-start gap-2">
                <h3 className="text-meta font-semibold text-muted-foreground">
                    Exemplo do formato
                </h3>
                <FormatPreview format={format} layout="lesson" />
            </div>
        </article>
    );
}
