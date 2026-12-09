import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/** Wide enough for a slice of the lane on a 2x screen; the canvas scales it with object-cover. */
const FRAME_WIDTH_PIXELS = 160;

interface FilmstripFramesInput {
    sourceUrl: string | null;
    /** The seconds of each frame, joined: a stable dependency where an array would change every render. */
    secondsKey: string;
}

function toFrameSeconds(secondsKey: string): Array<number> {
    if (secondsKey.length === 0) {
        return [];
    }

    return secondsKey.split(",").map(Number);
}

function drawFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement | undefined): void {
    const context = canvas?.getContext("2d") ?? null;

    if (canvas === undefined || context === null || video.videoWidth === 0) {
        return;
    }

    canvas.width = FRAME_WIDTH_PIXELS;
    canvas.height = Math.round((FRAME_WIDTH_PIXELS * video.videoHeight) / video.videoWidth);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
}

/** Dropping the source stops the download a pending seek started. */
function stopVideo(video: HTMLVideoElement): void {
    video.removeAttribute("src");
    video.load();
}

/** Seeks a detached video to each time in turn and paints it into the matching canvas. */
function startPainting(
    sourceUrl: string,
    canvases: Array<HTMLCanvasElement>,
    frameSeconds: Array<number>,
): () => void {
    const video = document.createElement("video");
    let frameIndex = 0;
    const seekToFrame = (): void => {
        const seconds = frameSeconds[frameIndex];

        if (seconds !== undefined) {
            video.currentTime = seconds;
        }
    };
    const paintAndContinue = (): void => {
        drawFrame(video, canvases[frameIndex]);
        frameIndex += 1;
        seekToFrame();
    };

    video.muted = true;
    video.preload = "metadata";
    video.addEventListener("loadedmetadata", seekToFrame, { once: true });
    video.addEventListener("seeked", paintAndContinue);
    video.src = sourceUrl;

    return () => {
        video.removeEventListener("seeked", paintAndContinue);
        stopVideo(video);
    };
}

/**
 * One detached video paints every frame into the canvases inside the returned container, instead
 * of a video element (and a decoder) per frame. A drawn canvas only shows the picture, so a video
 * from another origin needs no CORS.
 */
export function useFilmstripFrames(input: FilmstripFramesInput): RefObject<HTMLDivElement | null> {
    const { sourceUrl, secondsKey } = input;
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;

        if (sourceUrl === null || container === null) {
            return undefined;
        }

        const canvases = Array.from(container.querySelectorAll("canvas"));

        return startPainting(sourceUrl, canvases, toFrameSeconds(secondsKey));
    }, [sourceUrl, secondsKey]);

    return containerRef;
}
