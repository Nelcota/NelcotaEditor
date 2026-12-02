import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { claudeConnectionQueryOptions } from "#/modules/auth/model/claude-connection-queries";
import { FORMAT_RECORDING_LESSONS } from "#/modules/viral-formats/model/format-recording-lessons";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import type { ViralFormat } from "#/modules/viral-formats/model/viral-formats";
import { ChooseFormatButton } from "#/modules/viral-formats/ui/components/choose-format-button";

interface FormatLessonProps {
    format: ViralFormat;
    isClaudeConnected: boolean;
}

function FormatLesson({ format, isClaudeConnected }: FormatLessonProps): ReactNode {
    const formatId = format.id;
    const headingId = `lesson-${formatId}`;
    const steps = FORMAT_RECORDING_LESSONS[formatId];

    return (
        <li className="min-w-0">
            <article
                aria-labelledby={headingId}
                className="grid h-full grid-rows-[auto_1fr_auto] gap-4 rounded-2xl border border-card-border bg-card p-5 sm:p-6"
            >
                <h2 id={headingId} className="text-lg font-bold">
                    {format.name}
                </h2>
                <ol className="grid max-w-prose list-decimal gap-2.5 ps-5 text-sm marker:font-semibold">
                    {steps.map((step) => (
                        <li key={step} className="ps-1">
                            {step}
                        </li>
                    ))}
                </ol>
                <footer>
                    <ChooseFormatButton
                        format={format}
                        isClaudeConnected={isClaudeConnected}
                        label="Usar formato"
                    />
                </footer>
            </article>
        </li>
    );
}

export function FormatLessonsScreen(): ReactNode {
    const { data: connection } = useSuspenseQuery(claudeConnectionQueryOptions());
    const isClaudeConnected = typeof connection.connectedAt === "string";

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
            <header className="grid max-w-prose gap-2">
                <h1 className="text-title font-extrabold tracking-[-0.02em] sm:text-4xl">Aulas</h1>
                <p className="text-muted-foreground">
                    Como gravar seus vídeos para cada formato, do enquadramento ao roteiro.
                </p>
            </header>
            <ul className="grid gap-4 xl:grid-cols-2">
                {VIRAL_FORMATS.map((format) => (
                    <FormatLesson
                        key={format.id}
                        format={format}
                        isClaudeConnected={isClaudeConnected}
                    />
                ))}
            </ul>
        </div>
    );
}
