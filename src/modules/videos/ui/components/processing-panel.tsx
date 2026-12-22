import type { ReactNode } from "react";
import CheckIcon from "~icons/lucide/check";
import type { VideoStatus } from "#/modules/video-records/model/video-status";
import type { VideoSummary } from "#/modules/videos/model/video-views";
import { CancelVideoButton } from "#/modules/videos/ui/components/cancel-video-button";
import { ProcessingStatus } from "#/modules/videos/ui/components/processing-status";
import { StageCrewMascot } from "#/modules/videos/ui/components/stage-crew-mascot";
import { PROCESSING_STEPS } from "#/modules/videos/model/video-status-labels";
import { cn } from "#/shared/ui/cn";

type StepState = "done" | "current" | "upcoming";

const STEP_ORDER: Array<VideoStatus> = [
    "queued",
    "downloading",
    "transcribing",
    "selecting",
    "rendering",
    "done",
];

function stepState(stepStatus: VideoStatus, currentStatus: VideoStatus): StepState {
    const stepIndex = STEP_ORDER.indexOf(stepStatus);
    const currentIndex = STEP_ORDER.indexOf(currentStatus);

    if (stepIndex < currentIndex) {
        return "done";
    }

    if (stepIndex === currentIndex) {
        return "current";
    }

    return "upcoming";
}

const STEP_LABEL_STYLES: Record<StepState, string> = {
    done: "text-muted-foreground",
    current: "font-medium",
    upcoming: "text-muted-foreground",
};

interface StepCrewProps {
    status: VideoStatus;
    state: StepState;
}

function StepCrew({ status, state }: StepCrewProps): ReactNode {
    return (
        <span
            className={cn(
                "relative grid place-items-center",
                state === "upcoming" && "opacity-65 grayscale",
            )}
        >
            <StageCrewMascot
                status={status}
                isWorking={state === "current"}
                context="panel"
                className="size-14 @xl:size-20"
            />
            {state === "done" && (
                <span className="absolute -end-1 -bottom-1 grid size-4 place-items-center rounded-full bg-success text-background ring-2 ring-popover">
                    <CheckIcon className="size-2.5 [&_path]:stroke-[3.5]" aria-hidden="true" />
                </span>
            )}
        </span>
    );
}

function ProcessingSteps({ status }: { status: VideoStatus }): ReactNode {
    return (
        <ol className="processing-crew grid grid-cols-1 @3xs:grid-cols-2 gap-x-3 gap-y-5 @3xl:grid-cols-4 @3xl:gap-x-6">
            {PROCESSING_STEPS.map((step) => {
                const state = stepState(step.status, status);

                return (
                    <li
                        key={step.status}
                        aria-current={state === "current" && "step"}
                        className="grid min-w-0 content-start justify-items-center gap-2 text-center text-sm @md:text-base"
                    >
                        <StepCrew status={step.status} state={state} />
                        <span className={STEP_LABEL_STYLES[state]}>{step.label}</span>
                    </li>
                );
            })}
        </ol>
    );
}

export function ProcessingPanel({ video }: { video: VideoSummary }): ReactNode {
    const { status } = video;

    return (
        <section
            aria-label="Processamento do vídeo"
            className="@container grid grid-cols-1 gap-6 rounded-2xl border bg-popover p-3 sm:p-6"
        >
            <ProcessingStatus video={video} />
            <ProcessingSteps status={status} />
            <div className="flex flex-col gap-3 @lg:flex-row @lg:items-center @lg:justify-between">
                <p className="max-w-prose text-sm text-muted-foreground">
                    Pode fechar esta página: o processamento continua. Os cortes aparecem aqui e na
                    lista de vídeos assim que ficarem prontos.
                </p>
                <CancelVideoButton video={video} />
            </div>
        </section>
    );
}
