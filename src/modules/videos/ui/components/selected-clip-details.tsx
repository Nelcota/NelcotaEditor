import type { ClipView } from "#/modules/clips/model/clip-view";
import { DownloadLink } from "#/shared/ui/download-link";
import { SCORE_SCALE } from "#/modules/videos/model/clip-score";
import { CopyTitleButton } from "#/modules/videos/ui/components/copy-title-button";
import { RetryClipButton } from "#/modules/videos/ui/components/retry-clip-button";
import { ShareClipButton } from "#/modules/videos/ui/components/share-clip-button";
import { OpenInStudioLink } from "#/modules/videos/ui/components/open-in-studio-link";

/** The score and why the moment was picked, next to each other. */
function ClipReason({ clip }: { clip: ClipView }) {
    return (
        <p className="grid min-w-0 max-w-prose gap-1 text-sm">
            <span className="font-medium">
                Nota {clip.score}/{SCORE_SCALE}
            </span>
            {clip.reason.length > 0 && <span className="text-muted-foreground">{clip.reason}</span>}
        </p>
    );
}

interface SelectedClipDetailsProps {
    videoId: string;
    clip: ClipView;
    /** Whether the video is finished, so a failed clip can go back to the queue. */
    canRetry: boolean;
}

function ClipActions({ videoId, clip, canRetry }: SelectedClipDetailsProps) {
    const isBusy = canRetry === false;

    if (clip.status === "failed") {
        return (
            <>
                <RetryClipButton videoId={videoId} clipId={clip.id} isDisabled={isBusy} />
                <OpenInStudioLink videoId={videoId} clipId={clip.id} />
                <ShareClipButton videoId={videoId} clip={clip} />
            </>
        );
    }

    // Pending and rendering clips have no downloadUrl yet, so the link stays out until it is done.
    return (
        <>
            <DownloadLink href={clip.downloadUrl} label="Baixar corte" />
            <OpenInStudioLink videoId={videoId} clipId={clip.id} />
            <ShareClipButton videoId={videoId} clip={clip} />
            <CopyTitleButton title={clip.title} />
        </>
    );
}

/** Under the open row: why Brilho chose the clip and what to do with it. */
export function SelectedClipDetails({ videoId, clip, canRetry }: SelectedClipDetailsProps) {
    return (
        <div aria-live="polite" className="grid min-w-0 grid-cols-1 gap-4">
            <ClipReason clip={clip} />
            <div className="flex flex-wrap gap-2">
                <ClipActions videoId={videoId} clip={clip} canRetry={canRetry} />
            </div>
        </div>
    );
}
