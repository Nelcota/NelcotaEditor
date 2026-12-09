import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "#/db/database.server";
import { getSessionUser } from "#/modules/auth/server/get-session-user.server";
import { buildWebVtt } from "#/modules/transcription/model/build-web-vtt";
import { findTranscriptWords } from "#/modules/transcription/server/find-transcript-words.server";
import { respondWithCaptions } from "#/modules/transcription/server/respond-with-captions.server";
import type { TranscriptVersion } from "#/modules/transcription/server/respond-with-captions.server";
import { transcripts } from "#/modules/transcription/transcription.schema";
import { videos } from "#/modules/video-records/video-records.schema";
import { HTTP_NOT_FOUND, HTTP_UNAUTHORIZED } from "#/shared/server/http-response";

const videoIdSchema = z.uuid();

/**
 * The version of the owner's transcript, by primary keys only: a revalidation (most requests, since
 * the browser always asks) never reads the words. Null when the video is not theirs or has none.
 */
async function findOwnedTranscriptVersion(
    videoId: string,
    userId: string,
): Promise<TranscriptVersion | null> {
    const rows = await db
        .select({
            createdAt: transcripts.createdAt,
            rowVersion: sql<string>`${transcripts}.xmin::text`,
        })
        .from(videos)
        .innerJoin(transcripts, eq(transcripts.videoId, videos.id))
        .where(and(eq(videos.id, videoId), eq(videos.userId, userId)))
        .limit(1);

    return rows[0] ?? null;
}

async function loadWebVtt(videoId: string): Promise<string | null> {
    const words = await findTranscriptWords(videoId);

    if (words === null) {
        return null;
    }

    return buildWebVtt(words);
}

/** GET /api/videos/:videoId/captions: the transcript as WebVTT, for the video's owner only. */
export async function serveVideoCaptions(request: Request, videoId: string): Promise<Response> {
    const user = await getSessionUser(request.headers);

    if (user === null) {
        return new Response(null, { status: HTTP_UNAUTHORIZED });
    }

    const videoIdResult = videoIdSchema.safeParse(videoId);

    if (videoIdResult.success === false) {
        return new Response(null, { status: HTTP_NOT_FOUND });
    }

    const ownedVideoId = videoIdResult.data;
    const version = await findOwnedTranscriptVersion(ownedVideoId, user.id);

    if (version === null) {
        return new Response(null, { status: HTTP_NOT_FOUND });
    }

    return respondWithCaptions(request, { version, loadWebVtt: () => loadWebVtt(ownedVideoId) });
}
