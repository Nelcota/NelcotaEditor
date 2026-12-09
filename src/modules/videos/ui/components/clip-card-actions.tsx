import type { ReactNode } from "react";
import { CopyTitleButton } from "#/modules/videos/ui/components/copy-title-button";
import { OpenInStudioLink } from "#/modules/videos/ui/components/open-in-studio-link";
import type { LibraryClip } from "#/modules/videos/model/video-views";
import { DownloadLink } from "#/shared/ui/download-link";

/** Grows to share a row, and drops to its own row when the space is too narrow for both words. */
const SHARED_ROW_BUTTON_CLASS = "min-w-0 flex-auto";

/** A clip's actions: download on its own row, then edit and copy side by side. */
export function ClipCardActions({ item }: { item: LibraryClip }): ReactNode {
    const clip = item.clip;

    if (clip.downloadUrl === null) {
        return null;
    }

    return (
        <div className="flex flex-wrap gap-2">
            <DownloadLink
                href={clip.downloadUrl}
                label="Baixar"
                emphasis="secondary"
                className="min-w-0 basis-full"
            />
            <OpenInStudioLink
                videoId={item.videoId}
                clipId={clip.id}
                className={SHARED_ROW_BUTTON_CLASS}
                placeClassName="sr-only"
            />
            <CopyTitleButton title={clip.title} className={SHARED_ROW_BUTTON_CLASS} />
        </div>
    );
}
