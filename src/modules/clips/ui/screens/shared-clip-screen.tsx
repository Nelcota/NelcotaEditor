import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { AspectRatio } from "#/modules/clips/model/clip-format";
import type { SharedClip } from "#/modules/clips/model/shared-clip";
import { BrandLogo } from "#/shared/ui/brand-logo";
import { VerticalClipPlayer } from "#/shared/ui/media-player/vertical-clip-player";
import { TooltipProvider } from "#/shared/ui/tooltip";

interface SharedClipScreenProps {
    clip: SharedClip;
}

const FRAME_SHAPES: Record<AspectRatio, string> = {
    vertical: "aspect-9/16",
    square: "aspect-square",
    horizontal: "aspect-video",
};

/** What someone who got the link sees: the clip, its title and where it was made, no sign-in. */
export function SharedClipScreen({ clip }: SharedClipScreenProps): ReactNode {
    return (
        <div className="flex min-h-dvh flex-col items-center gap-8 px-4 py-8">
            <header className="max-w-full">
                <Link
                    to="/"
                    aria-label="Editor Oculto, página inicial"
                    className="inline-block rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99"
                >
                    <BrandLogo className="max-w-full flex-wrap justify-center wrap-anywhere whitespace-normal" />
                </Link>
            </header>
            <main className="grid w-full min-w-0 max-w-xs grid-cols-1 wrap-anywhere gap-4">
                {/* The player's buttons have tooltips; this page has no app layout to provide them. */}
                <TooltipProvider>
                    <VerticalClipPlayer
                        label={`Corte: ${clip.title}`}
                        fileUrl={clip.videoPath}
                        frameClassName={FRAME_SHAPES[clip.aspectRatio]}
                        posterUrl={clip.posterUrl ?? undefined}
                    />
                </TooltipProvider>
                <h1 className="text-lg font-semibold text-pretty">{clip.title}</h1>
            </main>
        </div>
    );
}
