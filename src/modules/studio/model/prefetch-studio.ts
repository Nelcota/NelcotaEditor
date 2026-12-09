import type { QueryClient } from "@tanstack/react-query";
import { rankClips } from "#/modules/videos/model/clip-ranking";
import { videoDetailsQueryOptions } from "#/modules/videos/model/video-queries";
import {
    clipStudioQueryOptions,
    studioWordsQueryOptions,
} from "#/modules/studio/model/studio-queries";
import { pickStudioClip } from "#/modules/studio/model/pick-studio-clip";

/**
 * Starts the clip's state and the transcript words with the page, the two requests the Studio
 * otherwise makes only after it mounts. Nothing to load when the address names no usable clip.
 */
export async function prefetchStudio(
    queryClient: QueryClient,
    videoId: string,
    clipId: string | undefined,
): Promise<void> {
    const details = await queryClient.ensureQueryData(videoDetailsQueryOptions(videoId));
    const pick = pickStudioClip(rankClips(details.clips), clipId);

    if (pick.kind !== "found") {
        return;
    }

    await Promise.all([
        queryClient.prefetchQuery(clipStudioQueryOptions(videoId, pick.clip.id)),
        queryClient.prefetchQuery(studioWordsQueryOptions(videoId)),
    ]);
}
