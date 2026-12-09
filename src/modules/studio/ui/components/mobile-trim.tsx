import ScissorsIcon from "~icons/lucide/scissors";
import type { ReactNode } from "react";
import { MAX_CLIP_SECONDS, MIN_CLIP_SECONDS } from "#/modules/clips/model/clip-limits";
import { clamp } from "#/modules/studio/client/timeline-geometry";
import type { StudioEditor } from "#/modules/studio/ui/hooks/use-studio-editor";
import { Button } from "#/shared/ui/button";
import { formatPreciseClock } from "#/modules/clips/model/clip-time";

const STEP_SECONDS = 0.5;

interface MobileTrimProps {
    editor: StudioEditor;
    videoDurationSeconds: number;
    /** Read on tap: the preview's time changes every frame, so it is not a prop. */
    readCurrentSeconds: () => number;
    isLocked: boolean;
}

interface EdgeRowProps {
    label: string;
    seconds: number;
    isLocked: boolean;
    onMove: (deltaSeconds: number) => void;
}

function EdgeRow({ label, seconds, isLocked, onMove }: EdgeRowProps): ReactNode {
    return (
        <div className="grid gap-1.5">
            <span className="text-sm font-semibold">{label}</span>
            <div className="grid grid-cols-[56px_1fr_56px] gap-2">
                <Button
                    variant="outline"
                    size="lg"
                    className="px-0"
                    aria-label={`${label}: meio segundo antes`}
                    disabled={isLocked}
                    onClick={() => onMove(-STEP_SECONDS)}
                >
                    −0,5
                </Button>
                <span className="grid h-11 place-items-center rounded-xl border bg-background text-base tabular-nums">
                    {formatPreciseClock(seconds).replace(".", ",")}
                </span>
                <Button
                    variant="outline"
                    size="lg"
                    className="px-0"
                    aria-label={`${label}: meio segundo depois`}
                    disabled={isLocked}
                    onClick={() => onMove(STEP_SECONDS)}
                >
                    +0,5
                </Button>
            </div>
        </div>
    );
}

/** Phones have no room to drag a timeline: the edges move in half-second steps instead. */
export function MobileTrim(props: MobileTrimProps): ReactNode {
    const { editor, videoDurationSeconds, readCurrentSeconds, isLocked } = props;
    const draft = editor.draft;
    const lengthSeconds = draft.endSeconds - draft.startSeconds;

    const moveStart = (seconds: number): void => {
        const earliest = Math.max(0, draft.endSeconds - MAX_CLIP_SECONDS);
        editor.trim(
            clamp(seconds, earliest, draft.endSeconds - MIN_CLIP_SECONDS),
            draft.endSeconds,
        );
    };

    const moveEnd = (seconds: number): void => {
        const latest = Math.min(videoDurationSeconds, draft.startSeconds + MAX_CLIP_SECONDS);
        editor.trim(
            draft.startSeconds,
            clamp(seconds, draft.startSeconds + MIN_CLIP_SECONDS, latest),
        );
    };

    return (
        <section
            aria-label="Trecho do corte"
            className="grid gap-3 rounded-2xl border bg-popover p-4"
        >
            <p className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                <ScissorsIcon className="size-4" aria-hidden="true" />
                Trecho · {Math.round(lengthSeconds)} s (de {MIN_CLIP_SECONDS} a {MAX_CLIP_SECONDS}{" "}
                s)
            </p>
            <EdgeRow
                label="Início"
                seconds={draft.startSeconds}
                isLocked={isLocked}
                onMove={(delta) => moveStart(draft.startSeconds + delta)}
            />
            <EdgeRow
                label="Fim"
                seconds={draft.endSeconds}
                isLocked={isLocked}
                onMove={(delta) => moveEnd(draft.endSeconds + delta)}
            />
            <Button
                variant="outline"
                size="lg"
                disabled={isLocked}
                onClick={() => moveStart(readCurrentSeconds())}
            >
                Usar o ponto da prévia como início
            </Button>
        </section>
    );
}
