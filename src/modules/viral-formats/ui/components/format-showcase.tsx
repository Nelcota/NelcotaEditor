import CircleCheckIcon from "~icons/lucide/circle-check";
import { useId, useRef } from "react";
import type { ReactNode } from "react";
import type { ViralFormat } from "#/modules/viral-formats/model/viral-formats";
import { ChooseFormatButton } from "#/modules/viral-formats/ui/components/choose-format-button";
import { FormatShowcaseVideo } from "#/modules/viral-formats/ui/components/format-showcase-video";
import { useRevealShownFormat } from "#/modules/viral-formats/ui/hooks/use-reveal-shown-format";

const SWAP_IN =
    "motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 motion-safe:ease-out";

interface FormatShowcaseProps {
    format: ViralFormat;
    isClaudeConnected: boolean;
}

/** The format on show: its example beside what it does and the way to start editing in it. */
export function FormatShowcase({ format, isClaudeConnected }: FormatShowcaseProps): ReactNode {
    const headingId = useId();
    const sectionRef = useRef<HTMLElement>(null);

    useRevealShownFormat(sectionRef, format.id);

    return (
        <section
            ref={sectionRef}
            aria-labelledby={headingId}
            className="grid grid-cols-1 items-center gap-6 rounded-2xl border border-card-border bg-card p-4 sm:p-5 @2xl/formats:grid-cols-[16rem_minmax(0,1fr)] @2xl/formats:p-6"
        >
            <FormatShowcaseVideo
                key={format.id}
                format={format}
                className={`mx-auto w-full min-w-0 max-w-64 ${SWAP_IN}`}
            />
            <div
                key={`${format.id}-details`}
                className={`grid max-w-xl content-start gap-4 motion-safe:slide-in-from-bottom-1 ${SWAP_IN}`}
            >
                <p className="text-xs font-bold tracking-eyebrow text-primary-ink uppercase">
                    {format.tagline}
                </p>
                <h2 id={headingId} className="text-title font-extrabold tracking-title">
                    {format.name}
                </h2>
                <p className="text-pretty text-muted-foreground">{format.description}</p>
                <ul className="grid gap-2.5">
                    {format.highlights.map((highlight) => (
                        <li key={highlight} className="flex items-start gap-2.5">
                            <CircleCheckIcon
                                aria-hidden="true"
                                className="mt-0.5 size-5 shrink-0 text-primary-ink"
                            />
                            {highlight}
                        </li>
                    ))}
                </ul>
                <ChooseFormatButton format={format} isClaudeConnected={isClaudeConnected} />
            </div>
        </section>
    );
}
