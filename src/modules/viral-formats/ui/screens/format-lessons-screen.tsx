import { useSuspenseQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import type { ReactNode } from "react";
import { claudeConnectionQueryOptions } from "#/modules/auth/model/claude-connection-queries";
import { FORMAT_RECORDING_LESSONS } from "#/modules/viral-formats/model/format-recording-lessons";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import type { ViralFormat } from "#/modules/viral-formats/model/viral-formats";
import { ChooseFormatButton } from "#/modules/viral-formats/ui/components/choose-format-button";
import { FormatPreview } from "#/modules/viral-formats/ui/components/format-preview";

interface FormatLessonProps {
    format: ViralFormat;
    isClaudeConnected: boolean;
}

function FormatLesson({ format, isClaudeConnected }: FormatLessonProps): ReactNode {
    const headingId = useId();
    const steps = FORMAT_RECORDING_LESSONS[format.id];

    return (
        <article
            aria-labelledby={headingId}
            className="@container/lesson min-w-0 flex-1 rounded-2xl border border-card-border bg-card @3xl/lessons:self-start"
        >
            <div className="flex flex-col gap-6 p-4 @lg/lesson:flex-row @lg/lesson:p-6">
                <div className="grid min-w-0 flex-1 grid-rows-[auto_1fr_auto] gap-5">
                    <header className="grid gap-1">
                        <h2 id={headingId} className="text-title font-extrabold tracking-tight">
                            {format.name}
                        </h2>
                        <p className="max-w-prose text-sm text-muted-foreground">
                            {format.tagline}
                        </p>
                    </header>
                    <div className="grid content-start gap-3">
                        <h3 className="text-base font-bold">Como gravar</h3>
                        <ol className="grid max-w-prose list-decimal gap-3 ps-5 text-sm marker:font-bold marker:text-primary-ink">
                            {steps.map((step) => (
                                <li key={step} className="ps-1">
                                    {step}
                                </li>
                            ))}
                        </ol>
                    </div>
                    <footer className="border-t border-card-border pt-4 @max-lg/lesson:[&_[data-slot=button]]:w-full">
                        <ChooseFormatButton
                            format={format}
                            isClaudeConnected={isClaudeConnected}
                            label="Usar formato"
                        />
                    </footer>
                </div>
                <div className="grid w-full shrink-0 content-start gap-2 @lg/lesson:w-52 @lg/lesson:self-start">
                    <h3 className="text-meta font-semibold text-muted-foreground">
                        Exemplo do formato
                    </h3>
                    <FormatPreview format={format} layout="lesson" />
                </div>
            </div>
        </article>
    );
}

interface LessonPickerProps {
    selected: ViralFormat;
    onSelect: (format: ViralFormat) => void;
}

function LessonPicker({ selected, onSelect }: LessonPickerProps): ReactNode {
    const groupId = useId();

    return (
        <fieldset className="min-w-0 shrink-0 @3xl/lessons:w-52">
            <legend className="ps-3 pb-2 text-meta font-semibold text-muted-foreground">
                Formato da aula
            </legend>
            <div className="grid grid-cols-2 gap-1.5 @3xl/lessons:grid-cols-1">
                {VIRAL_FORMATS.map((format) => (
                    <label
                        key={format.id}
                        htmlFor={`${groupId}-${format.id}`}
                        className="flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-3 py-2 text-sm leading-snug font-semibold text-muted-foreground hover:bg-accent hover:text-foreground has-checked:bg-secondary has-checked:text-foreground has-checked:inset-ring-1 has-checked:inset-ring-card-border has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring motion-safe:active:scale-99"
                    >
                        <input
                            id={`${groupId}-${format.id}`}
                            type="radio"
                            name={groupId}
                            checked={format.id === selected.id}
                            onChange={() => onSelect(format)}
                            className="size-4 shrink-0 accent-primary-solid outline-none"
                        />
                        <span className="min-w-0 wrap-break-word">{format.name}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

export function FormatLessonsScreen(): ReactNode {
    const { data: connection } = useSuspenseQuery(claudeConnectionQueryOptions());
    const [selected, selectFormat] = useState(VIRAL_FORMATS[0]);
    const isClaudeConnected = typeof connection.connectedAt === "string";

    if (selected === undefined) {
        return null;
    }

    return (
        <div className="@container/lessons grid min-w-0 grid-cols-1 gap-5">
            <header className="grid max-w-prose gap-1.5">
                <h1 className="text-title font-extrabold tracking-tight @lg/lessons:text-4xl">
                    Aulas
                </h1>
                <p className="text-muted-foreground">
                    Escolha um formato para ver como gravar e assistir a um exemplo.
                </p>
            </header>
            <div className="flex min-w-0 flex-col gap-5 @3xl/lessons:flex-row">
                <LessonPicker selected={selected} onSelect={selectFormat} />
                <FormatLesson
                    key={selected.id}
                    format={selected}
                    isClaudeConnected={isClaudeConnected}
                />
            </div>
        </div>
    );
}
