import type { ReactNode } from "react";
import type { VideoSummary } from "#/modules/videos/model/video-views";
import { VIDEO_STATUS_LABELS } from "#/modules/videos/model/video-status-labels";
import {
    MIN_PERCENT_FOR_ESTIMATE,
    useProcessingTiming,
} from "#/modules/videos/ui/hooks/use-processing-timing";
import type { ProcessingTiming } from "#/modules/videos/ui/hooks/use-processing-timing";
import { formatClock, formatTimeLeft } from "#/shared/ui/format";
import { Progress } from "#/shared/ui/progress";

const PROGRESS_LABEL = "Progresso do processamento";

function describeStage(video: VideoSummary): string {
    if (video.status === "queued") {
        return "Vídeo identificado. Começa assim que chegar a vez dele.";
    }

    return `${VIDEO_STATUS_LABELS[video.status]}…`;
}

function describeProgress(progressPercent: number, timing: ProcessingTiming): string {
    const { elapsedSeconds, secondsLeft } = timing;
    const percent = `${progressPercent}% do total`;

    if (secondsLeft !== null) {
        return `${percent} · faltam ${formatTimeLeft(secondsLeft)}`;
    }

    if (elapsedSeconds === null) {
        return percent;
    }

    return `${percent} · ${formatClock(elapsedSeconds)} desde o início · calculando quanto falta`;
}

/** No percent to show yet: a slice keeps moving so the screen never looks frozen. */
function ActivityBar(): ReactNode {
    return (
        <div
            role="progressbar"
            aria-label={PROGRESS_LABEL}
            aria-valuetext="Em andamento"
            className="relative h-2 w-full overflow-hidden rounded-full bg-primary/20"
        >
            <div className="h-full w-1/3 rounded-full bg-primary motion-safe:animate-[navigation-progress_1.4s_ease-in-out_infinite] motion-reduce:hidden" />
        </div>
    );
}

function ProgressBar({ progressPercent }: { progressPercent: number }): ReactNode {
    if (progressPercent < MIN_PERCENT_FOR_ESTIMATE) {
        return <ActivityBar />;
    }

    return <Progress value={progressPercent} aria-label={PROGRESS_LABEL} />;
}

/** The stage in words, how long it has run, how long is left, and a bar that shows it moving. */
export function ProcessingStatus({ video }: { video: VideoSummary }): ReactNode {
    const { processingStartedAt, progressPercent } = video;
    const timing = useProcessingTiming(processingStartedAt, progressPercent);

    return (
        <div className="grid gap-3">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                <p className="text-lg font-semibold @md:text-title">{describeStage(video)}</p>
                <p className="text-sm text-muted-foreground tabular-nums">
                    {describeProgress(progressPercent, timing)}
                </p>
            </div>
            <ProgressBar progressPercent={progressPercent} />
        </div>
    );
}
