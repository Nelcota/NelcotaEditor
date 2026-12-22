import type { ReactNode } from "react";
import { SCORE_LABEL, SCORE_SCALE } from "#/modules/videos/model/clip-score";
import { STAGE_CREW } from "#/modules/videos/model/stage-crew";
import type { LibraryClip } from "#/modules/videos/model/video-views";
import { ClipCardActions } from "#/modules/videos/ui/components/clip-card-actions";
import { ClipPreview } from "#/modules/videos/ui/components/clip-preview";
import { SourceVideoLink } from "#/modules/videos/ui/components/source-video-link";
import { formatClock } from "#/shared/ui/format";
import { ScoreChip } from "#/shared/ui/score-chip";

function HighlightCard({ item, rank }: { item: LibraryClip; rank: number }): ReactNode {
    const clip = item.clip;
    const durationSeconds = Math.round(clip.endSeconds - clip.startSeconds);

    return (
        <li className="grid min-w-0 grid-cols-1 content-start gap-3">
            <p className="flex flex-wrap items-baseline gap-2 text-sm text-muted-foreground tabular-nums">
                <span className="min-w-0 max-w-full text-4xl font-extrabold text-primary-ink">
                    <span className="sr-only">Posição </span>
                    {rank}
                </span>
                <ScoreChip
                    score={clip.score}
                    scale={SCORE_SCALE}
                    label={SCORE_LABEL}
                    mascotIndex={STAGE_CREW.selecting}
                />
                <span>{formatClock(durationSeconds)}</span>
            </p>
            <ClipPreview clip={clip} />
            <div className="grid min-w-0 gap-1.5">
                <h3
                    title={clip.title}
                    className="text-lg leading-snug font-bold text-balance [overflow-wrap:anywhere]"
                >
                    {clip.title}
                </h3>
                <p className="min-w-0 text-sm text-muted-foreground">
                    <SourceVideoLink item={item} />
                </p>
                {clip.reason.length > 0 && (
                    <p className="text-sm text-muted-foreground">{clip.reason}</p>
                )}
            </div>
            <ClipCardActions item={item} />
        </li>
    );
}

/** Maiores notas: the best clips, large and playing in place, ranked by Brilho's score. */
export function ClipHighlights({ items }: { items: Array<LibraryClip> }): ReactNode {
    if (items.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby="clip-highlights-title" className="grid gap-4">
            <h2 id="clip-highlights-title" className="text-lg font-bold">
                Maiores notas
            </h2>
            <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-6">
                {items.map((item, index) => (
                    <HighlightCard key={item.clip.id} item={item} rank={index + 1} />
                ))}
            </ol>
        </section>
    );
}
