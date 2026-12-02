import type { ReactNode } from "react";
import {
    FORMAT_EXAMPLE_HEIGHT,
    FORMAT_EXAMPLE_WIDTH,
} from "#/modules/viral-formats/model/viral-formats";
import type { ViralFormat } from "#/modules/viral-formats/model/viral-formats";
import { FormatCover } from "#/modules/viral-formats/ui/components/format-cover";
import { cn } from "#/shared/ui/cn";

interface FormatPreviewProps {
    format: ViralFormat;
    layout?: "dialog" | "lesson";
}

export function FormatPreview({ format, layout = "dialog" }: FormatPreviewProps): ReactNode {
    const example = format.example;

    if (example === undefined) {
        return (
            <FormatCover
                format={format}
                className={cn(
                    layout === "dialog" &&
                        "rounded-none max-sm:hidden sm:aspect-auto sm:h-full sm:min-h-96",
                )}
            />
        );
    }

    return (
        <video
            src={example.videoUrl}
            poster={example.posterUrl}
            width={FORMAT_EXAMPLE_WIDTH}
            height={FORMAT_EXAMPLE_HEIGHT}
            controls
            playsInline
            preload="none"
            aria-label={`Exemplo de vídeo no formato ${format.name}`}
            className={cn(
                "h-auto w-full bg-stage object-contain",
                example.frame === "horizontal" && "aspect-video",
                example.frame !== "horizontal" &&
                    layout === "dialog" &&
                    "aspect-clip-card sm:aspect-auto sm:h-full sm:min-h-96",
                layout === "lesson" && "rounded-xl",
                example.frame !== "horizontal" && layout === "lesson" && "aspect-format-cover",
            )}
        >
            <track kind="captions" src={example.captionsUrl} srcLang="pt-BR" label="Português" />
        </video>
    );
}
