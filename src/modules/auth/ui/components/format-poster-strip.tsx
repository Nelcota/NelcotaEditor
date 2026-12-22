import { CoverImage } from "#/shared/ui/cover-image";
import type { ReactNode } from "react";
import { cn } from "#/shared/ui/cn";

const POSTERS = [
    { formatId: "yap", isCenter: false },
    { formatId: "contrast", isCenter: false },
    { formatId: "split-screen", isCenter: true },
    { formatId: "dynamic-gamified", isCenter: false },
    { formatId: "ranking", isCenter: false },
] as const;

const POSTER_WIDTH = 135;
const POSTER_HEIGHT = 240;

/** A short row of format covers, so the way in shows what the app makes; decoration only. */
export function FormatPosterStrip(): ReactNode {
    return (
        <div
            aria-hidden="true"
            className="grid w-full max-w-72 grid-cols-[1fr_1fr_1.35fr_1fr_1fr] items-end gap-2 sm:max-w-100 sm:gap-3"
        >
            {POSTERS.map((poster) => (
                <CoverImage
                    key={poster.formatId}
                    src={`/viral-formats/${poster.formatId}-example-poster-small.webp`}

                    width={POSTER_WIDTH}
                    height={POSTER_HEIGHT}
                    decoding="async"
                    className={cn(
                        "aspect-[9/16] w-full min-w-0 rounded-lg bg-stage object-cover opacity-70",
                        poster.isCenter === true && "opacity-100",
                    )}
                />
            ))}
        </div>
    );
}
