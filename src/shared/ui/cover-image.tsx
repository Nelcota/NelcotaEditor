import { useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { BrandMark } from "#/shared/ui/brand-logo";
import { cn } from "#/shared/ui/cn";

type CoverImageProps = Pick<
    ComponentProps<"img">,
    "className" | "loading" | "decoding" | "width" | "height"
> & { src: string };

export function CoverImage({ src, className, ...imageProps }: CoverImageProps): ReactNode {
    const [failedSource, setFailedSource] = useState<string | null>(null);

    if (failedSource === src) {
        return (
            <span
                aria-hidden="true"
                className={cn(className, "grid place-items-center bg-secondary")}
            >
                <BrandMark className="h-auto w-1/2" />
            </span>
        );
    }

    return (
        <img
            {...imageProps}
            alt=""
            className={className}
            src={src}
            ref={(image) => {
                // A server-rendered image can fail before React attaches its error handler.
                if (image !== null && image.complete === true && image.naturalWidth === 0) {
                    setFailedSource(src);
                }
            }}
            onError={() => setFailedSource(src)}
        />
    );
}
