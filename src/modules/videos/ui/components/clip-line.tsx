import ChevronDownIcon from "~icons/lucide/chevron-down";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { SCORE_LABEL, SCORE_SCALE } from "#/modules/videos/model/clip-score";
import { STAGE_CREW } from "#/modules/videos/model/stage-crew";
import type { LibraryClip } from "#/modules/videos/model/video-views";
import { ClipPreview } from "#/modules/videos/ui/components/clip-preview";
import { CopyTitleButton } from "#/modules/videos/ui/components/copy-title-button";
import { OpenInStudioLink } from "#/modules/videos/ui/components/open-in-studio-link";
import { SourceVideoLink } from "#/modules/videos/ui/components/source-video-link";
import { VideoMascot } from "#/modules/videos/ui/components/video-mascot";
import { Button } from "#/shared/ui/button";
import { DownloadLink } from "#/shared/ui/download-link";
import { formatClock, formatShortDate } from "#/shared/ui/format";
import { ScoreChip } from "#/shared/ui/score-chip";

/** The open line: the clip plays at its own shape beside where it came from and the rest of its actions. */
function ClipLineDetails({ item, id }: { item: LibraryClip; id: string }): ReactNode {
    const clip = item.clip;
    const details = useRef<HTMLDivElement>(null);

    useEffect(() => {
        details.current?.scrollIntoView({ block: "nearest" });
    }, []);

    return (
        <div
            ref={details}
            id={id}
            className="grid grid-cols-1 gap-4 pb-4 @xl/line:grid-cols-[12rem_minmax(0,1fr)] @xl/line:ps-13"
        >
            <div className="w-full max-w-48">
                <ClipPreview clip={clip} />
            </div>
            <div className="grid content-start gap-3">
                <p className="min-w-0 text-sm text-muted-foreground">
                    <SourceVideoLink item={item} />
                </p>
                {clip.reason.length > 0 && (
                    <p className="max-w-prose text-sm text-muted-foreground">{clip.reason}</p>
                )}
                <div className="flex flex-wrap gap-2">
                    <OpenInStudioLink videoId={item.videoId} clipId={clip.id} />
                    <CopyTitleButton title={clip.title} />
                </div>
            </div>
        </div>
    );
}

/** One clip as a short line; Assistir opens it in place, so the list stays one line per clip. */
export function ClipLine({ item }: { item: LibraryClip }): ReactNode {
    const [isOpen, setIsOpen] = useState(false);
    const detailsId = useId();
    const clip = item.clip;
    const durationSeconds = Math.round(clip.endSeconds - clip.startSeconds);

    return (
        <li className="@container/line grid grid-cols-1">
            <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3 py-2.5 @xs/line:grid-cols-[2.5rem_minmax(0,1fr)_auto] @2xl/line:grid-cols-[2.5rem_minmax(0,1fr)_auto_auto]">
                <VideoMascot videoId={item.videoId} className="size-10" />
                <div className="grid min-w-0 gap-0.5">
                    <h3 title={clip.title} className="truncate text-sm font-semibold">
                        {clip.title}
                    </h3>
                    <p className="truncate text-xs text-muted-foreground">
                        {item.videoTitle} · {formatShortDate(item.createdAt)}
                    </p>
                </div>
                <p className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums @max-2xl/line:hidden">
                    <ScoreChip
                        score={clip.score}
                        scale={SCORE_SCALE}
                        label={SCORE_LABEL}
                        mascotIndex={STAGE_CREW.selecting}
                    />
                    {formatClock(durationSeconds)}
                </p>
                <div className="flex flex-wrap gap-1.5 @max-xs/line:col-span-full">
                    <Button
                        variant="ghost"
                        className="group"
                        aria-expanded={isOpen}
                        aria-controls={detailsId}
                        onClick={() => setIsOpen((wasOpen) => wasOpen === false)}
                    >
                        Assistir
                        <ChevronDownIcon
                            aria-hidden="true"
                            className="transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none"
                        />
                    </Button>
                    <DownloadLink
                        href={clip.downloadUrl}
                        label="Baixar"
                        emphasis="secondary"
                        className="@max-2xl/line:w-10 @max-2xl/line:px-0"
                        labelClassName="@max-2xl/line:sr-only"
                    />
                </div>
            </div>
            {isOpen === true && <ClipLineDetails item={item} id={detailsId} />}
        </li>
    );
}
