import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import type { ViralFormatId } from "#/modules/viral-formats/model/viral-formats";
import { FormatCover } from "#/modules/viral-formats/ui/components/format-cover";
import { cn } from "#/shared/ui/cn";

/**
 * Every format as a cover; each only puts its format on show, kept in the URL so it can be
 * shared. Opening the format is the showcase button's job alone: people want to see a format
 * before they commit to it, and a cover that opened it skipped that preview.
 */
export function FormatStrip({ shownId }: { shownId: ViralFormatId }): ReactNode {
    return (
        <nav aria-label="Formatos">
            <ul className="grid grid-cols-1 gap-3 @[12rem]/formats:grid-cols-2 @3xs/formats:grid-cols-3 @2xl/formats:grid-cols-6">
                {VIRAL_FORMATS.map((format) => (
                    <li key={format.id} className="min-w-0">
                        <Link
                            to="/formats"
                            search={{ format: format.id }}
                            replace
                            resetScroll={false}
                            aria-current={format.id === shownId && "page"}
                            className="group grid grid-cols-1 gap-2 rounded-md outline-none transition-[scale] focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99"
                        >
                            <FormatCover
                                format={format}
                                loading="lazy"
                                className={cn(
                                    "border-2 border-transparent opacity-70 transition-[border-color,opacity] group-hover:opacity-100",
                                    format.id === shownId && "border-primary-solid opacity-100",
                                )}
                            />
                            <span
                                className={cn(
                                    "px-1 text-sm font-semibold text-muted-foreground group-hover:text-foreground",
                                    format.id === shownId && "text-foreground",
                                )}
                            >
                                {format.name}
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
