import type { ReactNode } from "react";
import {
    FORMAT_EXAMPLE_HEIGHT,
    FORMAT_EXAMPLE_WIDTH,
} from "#/modules/viral-formats/model/viral-formats";
import type { ViralFormat } from "#/modules/viral-formats/model/viral-formats";
import { FormatCover } from "#/modules/viral-formats/ui/components/format-cover";

export function FormatPreview({ format }: { format: ViralFormat }): ReactNode {
    const example = format.example;

    if (example === undefined) {
        return <FormatCover format={format} />;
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
            className="aspect-format-cover h-auto w-full rounded-md bg-stage object-contain"
        >
            <track kind="captions" src={example.captionsUrl} srcLang="pt-BR" label="Português" />
        </video>
    );
}
