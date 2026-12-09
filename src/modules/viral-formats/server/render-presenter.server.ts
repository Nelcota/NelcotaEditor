import { writeFile } from "node:fs/promises";
import path from "node:path";
import { FRAME_HEIGHT, FRAME_WIDTH } from "#/modules/viral-formats/model/ass-overlay";
import type { PresenterPlan, PresenterTake } from "#/modules/viral-formats/model/presenter-plan";
import { getClipRenderCapacity } from "#/shared/server/clip-render-capacity.server";
import { localFileInput } from "#/shared/server/local-media-input.server";
import { runCommand } from "#/shared/server/run-command.server";

export const FRAMES_PER_SECOND = "30";
export const PRESENTER_FILE_NAME = "presenter.mp4";
const OUTPUT_FILE_NAME = "output.mp4";
const OVERLAY_FILE_NAME = "presenter.ass";
const TIME_DECIMALS = 3;
// Loudness normalization can produce non-finite samples when a kept take is completely silent.
const VOICE_LOUDNESS =
    "loudnorm=I=-14:TP=-1.5:LRA=11,aeval='if(isnan(val(ch))+isinf(val(ch)),0,val(ch))':channel_layout=same";
export const VIDEO_ENCODING = [
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    "-r",
    FRAMES_PER_SECOND,
];

interface RenderWorkspace {
    workDirectory: string;
    signal: AbortSignal;
}

export interface PresenterRenderInput extends RenderWorkspace {
    plan: PresenterPlan;
    rawVideoPath: string;
}

export interface PresenterEffects {
    videoFilter?: string;
    soundSource?: string;
    frameFilter?: string;
    takeVideoFilter?: (index: number) => string;
    audioTailSeconds?: number;
}

export function toRenderSeconds(value: number): string {
    return value.toFixed(TIME_DECIMALS);
}

interface FfmpegThreads {
    decoderThreads: string;
    encoderThreads: string;
}

/**
 * ffmpeg starts one thread per host core for every decoder, filter graph and encoder unless told
 * otherwise, and the container's CPU quota is far smaller than the host. Each input gets the
 * decoder threads, the filters and the encoder (the last argument is the output) the encoder's.
 */
export function buildFormatFfmpegArguments(
    args: ReadonlyArray<string>,
    threads: FfmpegThreads,
): Array<string> {
    const { decoderThreads, encoderThreads } = threads;
    const output = args.at(-1);

    if (output === undefined) {
        throw new RangeError("An ffmpeg run needs at least an output");
    }

    const options = args.slice(0, -1).flatMap((arg) => {
        if (arg === "-i") {
            return ["-threads", decoderThreads, arg];
        }

        return [arg];
    });

    return [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-filter_complex_threads",
        encoderThreads,
        "-filter_threads",
        encoderThreads,
        ...options,
        "-threads",
        encoderThreads,
        output,
    ];
}

/** Takes one of the worker's render slots, shared with clip renders, so encodes never pile up. */
export async function runFormatFfmpeg(
    args: Array<string>,
    workspace: RenderWorkspace,
): Promise<void> {
    const { slots, decoderThreads, encoderThreads } = getClipRenderCapacity();
    const ffmpegArguments = buildFormatFfmpegArguments(args, { decoderThreads, encoderThreads });

    await slots.run(workspace.signal, async () => {
        await runCommand("ffmpeg", ffmpegArguments, {
            workingDirectory: workspace.workDirectory,
            signal: workspace.signal,
        });
    });
}

function buildAudioFilters(soundSource: string | undefined): Array<string> {
    if (soundSource === undefined) {
        return [`[ca]${VOICE_LOUDNESS}[a]`];
    }

    return [
        `[ca]${VOICE_LOUDNESS},aresample=48000[voice]`,
        `${soundSource}[sound]`,
        "[voice][sound]amix=inputs=2:duration=first:normalize=0[a]",
    ];
}

function buildVideoFilters(effects: PresenterEffects | null): string {
    const crop = `crop=w='min(iw,ih*9/16)':h='min(ih,iw*16/9)',scale=${FRAME_WIDTH}:${FRAME_HEIGHT}`;
    const filters = [`[cv]${effects?.frameFilter ?? crop},fps=${FRAMES_PER_SECOND},setsar=1`];

    if (effects?.videoFilter !== undefined) {
        filters.push(effects.videoFilter);
    }

    if (effects !== null) {
        filters.push(`ass=${OVERLAY_FILE_NAME}`);
    }

    return `${filters.join(",")}[v]`;
}

function buildTakeAudio(
    takes: ReadonlyArray<PresenterTake>,
    index: number,
    tailLimit: number,
): string {
    const take = takes[index];

    if (take === undefined) {
        throw new Error("Missing presenter take");
    }

    const audio = `[0:a]atrim=start=${toRenderSeconds(take.start)}:end=${toRenderSeconds(take.end)},asetpts=PTS-STARTPTS`;
    const previous = takes[index - 1];

    if (tailLimit === 0 || previous === undefined) {
        return `${audio}[a${index}]`;
    }

    const tail = Math.min(tailLimit, take.start - previous.end, (take.end - take.start) / 2);

    if (tail < 0.001) {
        return `${audio}[a${index}]`;
    }

    const tailStart = toRenderSeconds(previous.end);
    const tailEnd = toRenderSeconds(previous.end + tail);

    // Fade the end of the previous take under the next picture without shifting its words.
    return [
        `${audio}[voice${index}]`,
        `[0:a]atrim=start=${tailStart}:end=${tailEnd},asetpts=PTS-STARTPTS,afade=t=out:st=0:d=${toRenderSeconds(tail)}[tail${index}]`,
        `[voice${index}][tail${index}]amix=inputs=2:duration=first:normalize=0[a${index}]`,
    ].join(";");
}

function buildPresenterFilter(plan: PresenterPlan, effects: PresenterEffects | null): string {
    const takes = plan.takes;
    const trims = takes.flatMap((take, index) => {
        const video = `[0:v]trim=start=${toRenderSeconds(take.start)}:end=${toRenderSeconds(take.end)},setpts=PTS-STARTPTS`;
        const crop = effects?.takeVideoFilter?.(index);
        const videoFilters = [video, crop].filter((filter) => filter !== undefined);

        return [
            `${videoFilters.join(",")}[v${index}]`,
            buildTakeAudio(takes, index, effects?.audioTailSeconds ?? 0),
        ];
    });
    const concatInputs = takes.map((_take, index) => `[v${index}][a${index}]`).join("");
    return [
        ...trims,
        `${concatInputs}concat=n=${takes.length}:v=1:a=1[cv][ca]`,
        buildVideoFilters(effects),
        ...buildAudioFilters(effects?.soundSource),
    ].join(";");
}

/** The kept takes, one after the other, with a 9:16 crop and an even voice level. */
export async function cutPresenter(
    input: PresenterRenderInput,
    effects: PresenterEffects | null = null,
): Promise<string> {
    const filter = buildPresenterFilter(input.plan, effects);
    let outputName = PRESENTER_FILE_NAME;

    if (effects !== null) {
        outputName = OUTPUT_FILE_NAME;
    }

    await runFormatFfmpeg(
        [
            ...localFileInput(input.rawVideoPath),
            "-filter_complex",
            filter,
            "-map",
            "[v]",
            "-map",
            "[a]",
            ...VIDEO_ENCODING,
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            "-movflags",
            "+faststart",
            outputName,
        ],
        input,
    );

    return outputName;
}

export async function renderPresenterOverlay(
    input: PresenterRenderInput,
    overlay: string,
    effects: PresenterEffects = {},
): Promise<string> {
    const { workDirectory } = input;
    await writeFile(path.join(workDirectory, OVERLAY_FILE_NAME), overlay);
    const outputName = await cutPresenter(input, effects);

    return path.join(workDirectory, outputName);
}
