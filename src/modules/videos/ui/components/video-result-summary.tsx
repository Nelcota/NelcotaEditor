import ClockIcon from "~icons/lucide/clock";
import FilmIcon from "~icons/lucide/film";
import ScissorsIcon from "~icons/lucide/scissors";
import YoutubeIcon from "~icons/lucide/youtube";
import type { ReactNode } from "react";
import { CLIP_LENGTH_LABELS } from "#/modules/preferences/model/preferences";
import { StageCrewMascot } from "#/modules/videos/ui/components/stage-crew-mascot";
import { VideoMascot } from "#/modules/videos/ui/components/video-mascot";
import { useVideoResultGesture } from "#/modules/videos/ui/hooks/use-video-result-gesture";
import { VIDEO_SOURCE_LABELS } from "#/modules/videos/model/video-status-labels";
import type { VideoSummary } from "#/modules/videos/model/video-views";
import { formatClock } from "#/shared/ui/format";
import { pluralize } from "#/shared/ui/pluralize";

const TAG_CLASS =
    "inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-lg bg-primary/15 px-2.5 text-xs font-semibold text-primary-ink [&>svg]:size-3.5";

/** The video as the reference's message bubble: its frame, its title and where it came from. */
function VideoBubble({ video }: { video: VideoSummary }): ReactNode {
    const thumbnailUrl = video.thumbnailUrl;
    const durationSeconds = video.durationSeconds;
    let sourceLine = VIDEO_SOURCE_LABELS[video.source];

    if (durationSeconds !== null) {
        sourceLine = `${sourceLine} · ${formatClock(durationSeconds)}`;
    }

    return (
        <div className="flex w-fit min-w-0 max-w-full flex-wrap items-center gap-3 justify-self-end rounded-2xl bg-secondary px-3 py-2.5">
            {thumbnailUrl === null && (
                <span className="grid h-10 w-16 shrink-0 place-items-center rounded-md bg-card">
                    <VideoMascot videoId={video.id} className="size-6" />
                </span>
            )}
            {thumbnailUrl !== null && (
                <img
                    src={thumbnailUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-10 w-16 shrink-0 rounded-md object-cover"
                />
            )}
            <div className="grid min-w-0 grow basis-28 grid-cols-1">
                <span className="text-sm font-medium wrap-anywhere">{video.title}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{sourceLine}</span>
            </div>
        </div>
    );
}

/** When fewer clips came out than were asked for, says why instead of leaving a silent gap. */
function FewerClipsNote({ video }: { video: VideoSummary }): ReactNode {
    const requestedClipCount = video.requestedClipCount;

    if (video.readyClipCount >= requestedClipCount) {
        return null;
    }

    return (
        <p className="text-sm text-muted-foreground">
            Você pediu {requestedClipCount}. Só viram corte os momentos com começo, meio e fim.
        </p>
    );
}

/**
 * Over a finished video's clips, the reference's answer: the video as a bubble, one sentence on
 * what came out, and the settings it used as tags.
 */
export function VideoResultSummary({ video }: { video: VideoSummary }): ReactNode {
    const readyClipCount = video.readyClipCount;
    const completionMascot = useVideoResultGesture(video, "done");

    if (video.status !== "done") {
        return null;
    }

    return (
        <section aria-label="Resumo do vídeo" className="grid grid-cols-1 gap-3">
            <VideoBubble video={video} />
            <div className="flex items-center gap-2">
                <span ref={completionMascot} className="inline-flex shrink-0">
                    <StageCrewMascot status="done" className="size-8" />
                </span>
                <p className="text-sm">
                    Separei {readyClipCount}{" "}
                    {pluralize(readyClipCount, "momento", "melhores momentos")} do vídeo, já em 9:16
                    e com legenda.
                </p>
            </div>
            <FewerClipsNote video={video} />
            <ul aria-label="Como foi cortado" className="flex flex-wrap gap-1.5">
                <li className={TAG_CLASS}>
                    <ScissorsIcon aria-hidden="true" />
                    {readyClipCount} {pluralize(readyClipCount, "corte", "cortes")}
                </li>
                <li className={TAG_CLASS}>
                    <ClockIcon aria-hidden="true" />
                    Duração: {CLIP_LENGTH_LABELS[video.clipLength]}
                </li>
                <li className={TAG_CLASS}>
                    {video.source === "youtube" && <YoutubeIcon aria-hidden="true" />}
                    {video.source === "upload" && <FilmIcon aria-hidden="true" />}
                    {VIDEO_SOURCE_LABELS[video.source]}
                </li>
            </ul>
        </section>
    );
}
