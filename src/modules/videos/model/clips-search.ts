import { z } from "zod";
import { MAX_CLIP_SEARCH_LENGTH } from "#/modules/videos/model/library-clips-page";

/** The Cortes tab's URL state: the search. An empty one stays out of the URL. */
export const clipsSearchSchema = z.object({
    q: z.string().trim().max(MAX_CLIP_SEARCH_LENGTH).optional().catch(undefined),
});

export type ClipsSearch = z.infer<typeof clipsSearchSchema>;

export function toClipsSearch(query: string): ClipsSearch {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length === 0) {
        return {};
    }

    return { q: trimmedQuery };
}
