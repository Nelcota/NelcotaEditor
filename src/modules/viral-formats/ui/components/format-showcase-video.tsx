import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import {
    FORMAT_EXAMPLE_HEIGHT,
    FORMAT_EXAMPLE_WIDTH,
} from "#/modules/viral-formats/model/viral-formats";
import type { ViralFormat } from "#/modules/viral-formats/model/viral-formats";
import { FormatCover } from "#/modules/viral-formats/ui/components/format-cover";
import { cn } from "#/shared/ui/cn";
import { useTrackPromise } from "#/shared/ui/use-track-promise";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Switching formats unmounts a video mid-start; that abort is expected, not a failure. */
async function playUnlessInterrupted(video: HTMLVideoElement): Promise<void> {
    try {
        await video.play();
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
            return;
        }

        throw error;
    }
}

interface FormatShowcaseVideoProps {
    format: ViralFormat;
    className?: string;
}

/**
 * The format's example, starting silent and looping so the edit shows at a glance. Its controls
 * turn the sound and the Portuguese captions on. Reduced motion leaves it on the poster.
 */
export function FormatShowcaseVideo({ format, className }: FormatShowcaseVideoProps): ReactNode {
    const videoRef = useRef<HTMLVideoElement>(null);
    const track = useTrackPromise();
    const example = format.example;

    useEffect(() => {
        const video = videoRef.current;

        if (video === null || window.matchMedia(REDUCED_MOTION).matches === true) {
            return;
        }

        track(playUnlessInterrupted(video));
    }, [track]);

    if (example === undefined) {
        return <FormatCover format={format} className={className} />;
    }

    return (
        <video
            ref={videoRef}
            src={example.videoUrl}
            poster={example.posterUrl}
            width={FORMAT_EXAMPLE_WIDTH}
            height={FORMAT_EXAMPLE_HEIGHT}
            muted
            loop
            controls
            playsInline
            preload="metadata"
            aria-label={`Exemplo de vídeo no formato ${format.name}`}
            className={cn(
                "aspect-format-cover w-full rounded-xl bg-stage object-contain",
                className,
            )}
        >
            <track kind="captions" src={example.captionsUrl} srcLang="pt-BR" label="Português" />
        </video>
    );
}
