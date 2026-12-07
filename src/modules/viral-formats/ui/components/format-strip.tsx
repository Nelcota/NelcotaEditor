import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { myEditorAccessQueryOptions } from "#/modules/billing/model/subscription-queries";
import type { NewBatchFormat } from "#/modules/viral-formats/model/edit-session";
import { isNewBatchFormat } from "#/modules/viral-formats/model/edit-session";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import type { ViralFormat, ViralFormatId } from "#/modules/viral-formats/model/viral-formats";
import { FormatCover } from "#/modules/viral-formats/ui/components/format-cover";
import { useOpenFormatWorkspace } from "#/modules/viral-formats/ui/hooks/use-open-format-workspace";
import { cn } from "#/shared/ui/cn";

const ITEM_CLASS =
    "group grid w-full gap-2 rounded-xl text-start outline-none transition-[scale] focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99";

function CoverWithName({ format, isShown }: { format: ViralFormat; isShown: boolean }): ReactNode {
    return (
        <>
            <FormatCover
                format={format}
                loading="lazy"
                className={cn(
                    "border-2 border-transparent opacity-70 transition-[border-color,opacity] group-hover:opacity-100",
                    isShown && "border-primary-solid opacity-100",
                )}
            />
            <span
                className={cn(
                    "px-1 text-sm font-semibold text-muted-foreground group-hover:text-foreground",
                    isShown && "text-foreground",
                )}
            >
                {format.name}
            </span>
        </>
    );
}

/** A cover that goes straight into its format, as the showcase's Escolher formato does. */
function OpenFormatCover(props: {
    format: ViralFormat;
    formatId: NewBatchFormat;
    isShown: boolean;
}): ReactNode {
    const { format, formatId, isShown } = props;
    const open = useOpenFormatWorkspace(formatId);

    return (
        <>
            <button
                type="button"
                aria-label={`Editar no formato ${format.name}`}
                aria-busy={open.isPending}
                disabled={open.isPending}
                className={ITEM_CLASS}
                onClick={() => open.mutate()}
            >
                <CoverWithName format={format} isShown={isShown} />
            </button>
            {open.isError === true && (
                <p role="alert" className="px-1 text-meta text-destructive">
                    Não foi possível abrir. Tente de novo.
                </p>
            )}
        </>
    );
}

/** A cover that only puts its format on show, where the showcase says what is missing to edit. */
function ShowFormatCover({
    format,
    isShown,
}: {
    format: ViralFormat;
    isShown: boolean;
}): ReactNode {
    return (
        <Link
            to="/formats"
            search={{ format: format.id }}
            replace
            resetScroll={false}
            aria-current={isShown && "page"}
            className={ITEM_CLASS}
        >
            <CoverWithName format={format} isShown={isShown} />
        </Link>
    );
}

interface FormatStripItemProps {
    format: ViralFormat;
    isShown: boolean;
    canEdit: boolean;
}

function FormatStripItem({ format, isShown, canEdit }: FormatStripItemProps): ReactNode {
    const formatId = format.id;

    if (canEdit === false || isNewBatchFormat(formatId) === false) {
        return <ShowFormatCover format={format} isShown={isShown} />;
    }

    return <OpenFormatCover format={format} formatId={formatId} isShown={isShown} />;
}

interface FormatStripProps {
    shownId: ViralFormatId;
    isClaudeConnected: boolean;
}

/** Every format as a cover; a click opens the format when the person can already edit in it. */
export function FormatStrip({ shownId, isClaudeConnected }: FormatStripProps): ReactNode {
    // Until the answer arrives the covers open formats; the server still refuses without access.
    const { data: hasEditorAccess } = useQuery(myEditorAccessQueryOptions());

    return (
        <nav aria-label="Formatos">
            <ul className="grid grid-cols-3 gap-3 @2xl/formats:grid-cols-6">
                {VIRAL_FORMATS.map((format) => (
                    <li key={format.id} className="grid min-w-0 content-start gap-1">
                        <FormatStripItem
                            format={format}
                            isShown={format.id === shownId}
                            canEdit={hasEditorAccess !== false && isClaudeConnected}
                        />
                    </li>
                ))}
            </ul>
        </nav>
    );
}
