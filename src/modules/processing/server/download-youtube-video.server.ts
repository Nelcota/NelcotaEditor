import { writeFile } from "node:fs/promises";
import path from "node:path";
import {
    FORMATS_MARKER,
    PROGRESS_MARKER,
    createYoutubeDownloadProgressParser,
} from "#/modules/processing/server/youtube-download-progress.server";
import { MAX_VIDEO_DURATION_SECONDS } from "#/modules/video-records/model/video-status";
import type { Video } from "#/modules/video-records/video-records.schema";
import { getEnvironment } from "#/shared/server/env.server";
import { CommandFailedError, runCommand } from "#/shared/server/run-command.server";
import { UserFacingError } from "#/shared/server/user-facing-error";

const MAX_FILE_SIZE = "4G";
const FORMAT_SELECTOR = "bv*[height<=1080]+ba/b[height<=1080]/b";
// H.264 decodes several times faster than AV1/VP9 on CPU, which speeds up every render.
const FORMAT_SORT = "vcodec:h264,res:1080,acodec:m4a";
const CONCURRENT_FRAGMENTS = "4";
const TITLE_MARKER = "NELCOTA_TITLE ";
const FILE_MARKER = "NELCOTA_FILE ";
const DURATION_MARKER = "NELCOTA_DURATION ";
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const MAX_VIDEO_HOURS = MAX_VIDEO_DURATION_SECONDS / (SECONDS_PER_MINUTE * MINUTES_PER_HOUR);
const OUTPUT_FILE_TEMPLATE = "source.%(ext)s";
const MERGE_OUTPUT_FORMAT = "mp4";
const COOKIES_FILE_NAME = "youtube-cookies.txt";
// A connection that sends nothing for this long is dead; yt-dlp retries it instead of hanging.
const SOCKET_TIMEOUT_SECONDS = "30";
// The largest file (MAX_FILE_SIZE) at about 1 MB/s, plus the merge; a download slower than that
// holds a worker slot for nothing, and a hung yt-dlp must not hold it forever.
const DOWNLOAD_TIMEOUT_MILLISECONDS = 90 * 60 * 1000;
const OWNER_ONLY_FILE_MODE = 0o600;

export interface DownloadedVideo {
    /** Absolute path of the merged file inside the output directory. */
    localPath: string;
    title: string;
}

interface DownloadOptions {
    /** An absolute, empty folder of the worker; partial files stay there for its owner to remove. */
    outputDirectory: string;
    signal: AbortSignal;
    onProgress: (percent: number) => void;
}

function buildCookiesArguments(cookiesPath: string | null): Array<string> {
    if (cookiesPath === null) {
        return [];
    }

    return ["--cookies", cookiesPath];
}

export function buildYtDlpArguments(
    url: string,
    outputTemplate: string,
    cookiesPath: string | null,
): Array<string> {
    return [
        // A config file dropped on the machine must not add options (exec hooks, proxies, paths).
        "--ignore-config",
        ...buildCookiesArguments(cookiesPath),
        "--no-playlist",
        // Second guard behind the server schema: never walk more than one entry of a list.
        "--playlist-items",
        "1",
        // The worker image has Bun only; its "node" is a shim that cannot solve YouTube's challenges.
        "--js-runtimes",
        "bun",
        "--format",
        FORMAT_SELECTOR,
        "--format-sort",
        FORMAT_SORT,
        "--socket-timeout",
        SOCKET_TIMEOUT_SECONDS,
        "--concurrent-fragments",
        CONCURRENT_FRAGMENTS,
        "--merge-output-format",
        MERGE_OUTPUT_FORMAT,
        "--max-filesize",
        MAX_FILE_SIZE,
        "--match-filter",
        `duration <= ${MAX_VIDEO_DURATION_SECONDS}`,
        "--output",
        outputTemplate,
        "--progress",
        "--newline",
        "--progress-template",
        `download:${PROGRESS_MARKER}[%(info.format_id)j,%(progress._percent)j]`,
        // pre_process runs before --match-filter, so a video it skips still reports its length.
        "--print",
        `pre_process:${DURATION_MARKER}%(duration)j`,
        "--print",
        `before_dl:${FORMATS_MARKER}%(requested_formats.:.format_id,format_id)j`,
        "--print",
        `after_move:${TITLE_MARKER}%(title)s`,
        "--print",
        `after_move:${FILE_MARKER}%(filepath)s`,
        "--",
        url,
    ];
}

/**
 * yt-dlp rewrites the cookies file as YouTube rotates them, so each run gets its own copy inside
 * its work folder, which goes away with the run.
 */
async function writeCookiesFile(outputDirectory: string): Promise<string | null> {
    const encodedCookies = getEnvironment().YOUTUBE_COOKIES_BASE64;

    if (encodedCookies === undefined) {
        return null;
    }

    const cookiesPath = path.join(outputDirectory, COOKIES_FILE_NAME);
    await writeFile(cookiesPath, Buffer.from(encodedCookies, "base64"), {
        mode: OWNER_ONLY_FILE_MODE,
    });
    return cookiesPath;
}

async function runYtDlp(url: string, options: DownloadOptions): Promise<string> {
    const outputDirectory = options.outputDirectory;
    const outputTemplate = path.join(outputDirectory, OUTPUT_FILE_TEMPLATE);
    const cookiesPath = await writeCookiesFile(outputDirectory);
    const timeoutSignal = AbortSignal.timeout(DOWNLOAD_TIMEOUT_MILLISECONDS);

    try {
        return await runCommand("yt-dlp", buildYtDlpArguments(url, outputTemplate, cookiesPath), {
            signal: AbortSignal.any([options.signal, timeoutSignal]),
            onOutputLine: createYoutubeDownloadProgressParser(options.onProgress),
        });
    } catch (error) {
        if (error instanceof CommandFailedError) {
            throw new UserFacingError(
                "Não foi possível baixar o vídeo do YouTube. Confira se o vídeo é público ou não listado e tente de novo.",
                { cause: error },
            );
        }

        // Only the run's own signal means a cancel; the time limit is a failure the person sees.
        if (options.signal.aborted === false && timeoutSignal.aborted === true) {
            throw new UserFacingError(
                "O download do YouTube demorou demais e foi interrompido. Tente de novo mais tarde.",
                { cause: error },
            );
        }

        throw error;
    }
}

function readMarkedLine(output: string, marker: string): string | null {
    const line = output.split("\n").find((candidate) => candidate.startsWith(marker));

    if (line === undefined) {
        return null;
    }

    return line.slice(marker.length).trim();
}

function formatHoursAndMinutes(durationSeconds: number): string {
    const totalMinutes = Math.floor(durationSeconds / SECONDS_PER_MINUTE);
    const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
    const minutes = String(totalMinutes % MINUTES_PER_HOUR).padStart(2, "0");

    return `${hours}h${minutes}min`;
}

/** yt-dlp exits cleanly without a file when --match-filter or --max-filesize skips the video. */
export function describeSkippedDownload(output: string): string {
    const durationSeconds = Number(readMarkedLine(output, DURATION_MARKER));

    if (Number.isFinite(durationSeconds) === true && durationSeconds > MAX_VIDEO_DURATION_SECONDS) {
        return `Este vídeo tem ${formatHoursAndMinutes(durationSeconds)} e o limite é de ${MAX_VIDEO_HOURS} horas. Corte o vídeo e envie o arquivo, ou escolha outro link.`;
    }

    return "O YouTube não liberou este vídeo para download. Confira se ele é público e não é uma transmissão ao vivo.";
}

export async function downloadYoutubeVideo(
    video: Pick<Video, "sourceUrl" | "title">,
    options: DownloadOptions,
): Promise<DownloadedVideo> {
    const sourceUrl = video.sourceUrl;

    if (sourceUrl === null) {
        throw new UserFacingError("Este vídeo não tem link do YouTube.");
    }

    const output = await runYtDlp(sourceUrl, options);
    const downloadedFile = readMarkedLine(output, FILE_MARKER);

    if (downloadedFile === null) {
        throw new UserFacingError(describeSkippedDownload(output));
    }

    return {
        // Only the name is taken from yt-dlp's output, so the path cannot leave the folder.
        localPath: path.join(options.outputDirectory, path.basename(downloadedFile)),
        title: readMarkedLine(output, TITLE_MARKER) ?? video.title,
    };
}
