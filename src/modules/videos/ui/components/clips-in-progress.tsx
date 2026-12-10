import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { toCrewLine } from "#/modules/videos/model/crew-lines";
import { workingVideosQueryOptions } from "#/modules/videos/model/video-queries";
import type { VideoSummary } from "#/modules/videos/model/video-views";
import { StageCrewMascot } from "#/modules/videos/ui/components/stage-crew-mascot";
import { Progress } from "#/shared/ui/progress";

function WorkingVideoRow({ video }: { video: VideoSummary }): ReactNode {
    const progressPercent = video.progressPercent;

    return (
        <li>
            <Link
                to="/videos/$videoId"
                params={{ videoId: video.id }}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-card-border bg-card px-4 py-3 outline-none transition-[background-color,scale] hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99"
            >
                <span
                    title={video.title}
                    className="min-w-0 flex-1 basis-48 truncate text-sm font-semibold"
                >
                    {video.title}
                </span>
                <span className="flex items-center gap-2 text-meta text-muted-foreground">
                    <StageCrewMascot status={video.status} isWorking className="size-5" />
                    {toCrewLine(video)}
                </span>
                <Progress
                    value={progressPercent}
                    className="h-1.5 w-32 bg-muted"
                    aria-label={`Progresso: ${progressPercent}%`}
                />
            </Link>
        </li>
    );
}

/** The videos still at work, above the clips, so the person sees what is coming. */
export function ClipsInProgress(): ReactNode {
    const { data: workingVideos } = useQuery(workingVideosQueryOptions());

    // Loading, failed or nothing at work: the clips below are the whole page.
    if (workingVideos === undefined || workingVideos.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby="clips-in-progress-title" className="grid gap-2">
            <h2 id="clips-in-progress-title" className="sr-only">
                Em andamento
            </h2>
            <ul className="grid grid-cols-1 gap-2">
                {workingVideos.map((video) => (
                    <WorkingVideoRow key={video.id} video={video} />
                ))}
            </ul>
        </section>
    );
}
