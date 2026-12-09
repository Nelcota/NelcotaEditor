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
        <div aria-hidden="true" className="flex items-end justify-center gap-2 sm:gap-3">
            {POSTERS.map((poster) => (
                <img
                    key={poster.formatId}
                    src={`/viral-formats/${poster.formatId}-example-poster-small.webp`}
                    alt=""
                    width={POSTER_WIDTH}
                    height={POSTER_HEIGHT}
                    decoding="async"
                    className={cn(
                        "aspect-[9/16] w-12 rounded-lg bg-stage object-cover opacity-70 sm:w-16",
                        poster.isCenter === true && "w-16 opacity-100 sm:w-24",
                    )}
                />
            ))}
        </div>
    );
}
