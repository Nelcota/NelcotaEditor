import path from "node:path";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import { HTTP_NOT_FOUND } from "#/shared/server/http-response";
import { respondWithFileRange } from "#/shared/server/serve-file-range.server";

/**
 * Outside public/, so this route serves them: Nitro's static handler answers a video with the whole
 * file, read into memory, with no Range support for seeking. The web image copies the folder.
 */
const EXAMPLES_DIRECTORY = path.resolve(process.cwd(), "media", "viral-formats");
// Re-encoded examples keep their names, so browsers keep them a week instead of forever.
const EXAMPLE_CACHE_CONTROL = "public, max-age=604800";
// The address has no extension: the Vite dev server answers any /api path ending in .mp4 as a
// missing static file before this route runs.
const EXAMPLE_EXTENSION = ".mp4";

/** Only the files the formats point at: the name never reaches the disk unless it is one of these. */
const EXAMPLE_FILE_NAMES = new Set(
    VIRAL_FORMATS.flatMap((format) => {
        const example = format.example;

        if (example === undefined) {
            return [];
        }

        return [path.posix.basename(example.videoUrl)];
    }),
);

/** GET /api/viral-formats/:name: a format's example video, streamed with Range for seeking. */
export async function serveFormatExample(request: Request, fileName: string): Promise<Response> {
    if (EXAMPLE_FILE_NAMES.has(fileName) === false) {
        return new Response(null, { status: HTTP_NOT_FOUND });
    }

    const headers = new Headers({
        "Content-Type": "video/mp4",
        "Cache-Control": EXAMPLE_CACHE_CONTROL,
        "X-Content-Type-Options": "nosniff",
    });

    return await respondWithFileRange(
        request,
        path.join(EXAMPLES_DIRECTORY, `${fileName}${EXAMPLE_EXTENSION}`),
        headers,
    );
}
