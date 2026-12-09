import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";
import { claudeConnectionQueryOptions } from "#/modules/auth/model/claude-connection-queries";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import { GuidedFormatLesson } from "#/modules/viral-formats/ui/components/guided-format-lesson";
import { LessonFormatPicker } from "#/modules/viral-formats/ui/components/lesson-format-picker";
import { ScreenTitle } from "#/shared/ui/screen-title";

export function FormatLessonsScreen(): ReactNode {
    const { data: connection } = useSuspenseQuery(claudeConnectionQueryOptions());
    const [selected, selectFormat] = useState(VIRAL_FORMATS[0]);
    const isClaudeConnected = typeof connection.connectedAt === "string";

    if (selected === undefined) {
        return null;
    }

    return (
        <div className="@container/lessons grid min-w-0 grid-cols-1 gap-8">
            <header className="grid max-w-2xl gap-2">
                <ScreenTitle eyebrow="Editor Oculto" title="Aulas" />
                <p className="max-w-xl text-pretty text-muted-foreground">
                    Três passos para gravar o bruto de cada formato.
                </p>
            </header>
            <LessonFormatPicker selected={selected} onSelect={selectFormat} />
            <GuidedFormatLesson
                key={selected.id}
                format={selected}
                isClaudeConnected={isClaudeConnected}
            />
        </div>
    );
}
