import { Link } from "@tanstack/react-router";
import { SessionNewBatchButton } from "#/modules/viral-formats/ui/components/session-new-batch-button";
import { useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import type { EditWorkspace, SessionNote } from "#/modules/viral-formats/model/edit-session";
import { isNewBatchFormat } from "#/modules/viral-formats/model/edit-session";
import { SessionFormatAssets } from "#/modules/viral-formats/ui/components/session-format-assets";
import { SessionAdjustments } from "#/modules/viral-formats/ui/components/session-adjustments";
import { SessionRequestForm } from "#/modules/viral-formats/ui/components/session-request-form";
import { Button } from "#/shared/ui/button";
import { ClaudeLogo } from "#/shared/ui/claude-logo";
import { CopyTextButton } from "#/shared/ui/copy-text-button";

/** After the batch is sent: what to tell Claude, ready to copy. */
function QueuedForClaude({
    headingRef,
    notes,
    formatName,
}: {
    headingRef: RefObject<HTMLHeadingElement | null>;
    notes: ReadonlyArray<SessionNote>;
    formatName: string;
}): ReactNode {
    const request = `Edite a minha fila do Editor Oculto no formato ${formatName}.`;
    return (
        <div className="grid gap-4">
            <div className="grid gap-1.5">
                <h2
                    ref={headingRef}
                    tabIndex={-1}
                    id="session-actions"
                    className="flex items-center gap-2.5 text-lg leading-tight font-bold"
                >
                    <ClaudeLogo className="size-5 shrink-0" />
                    Continue no Claude
                </h2>
                <p className="text-sm text-pretty text-muted-foreground">
                    Copie o pedido abaixo e envie na conversa deste formato no Claude.
                </p>
            </div>
            <div className="grid min-w-0 gap-2">
                <p className="rounded-xl border border-card-border bg-background p-3 text-sm">
                    {request}
                </p>
                <CopyTextButton text={request} label="Copiar pedido" className="h-11 w-full" />
                <Button asChild variant="outline" className="min-h-11">
                    <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">
                        Abrir Claude
                    </a>
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">
                Precisa de ajuda?{" "}
                <Link
                    to="/claude"
                    className="font-semibold text-primary-ink underline underline-offset-4"
                >
                    Conectar Claude
                </Link>
            </p>
            <SessionAdjustments notes={notes} />
        </div>
    );
}

/** A failed edit sends its video back to Claude, so it counts as not edited yet. */
function canSendMoreVideos(session: EditWorkspace): boolean {
    const editedVideoIds = new Set(
        session.edits.filter((edit) => edit.status !== "failed").map((edit) => edit.videoId),
    );
    return session.videos.some(
        (video) => video.hasFailed === false && editedVideoIds.has(video.id) === false,
    );
}

export function SessionActions({
    session,
    uploadsRunning,
}: {
    session: EditWorkspace;
    uploadsRunning: number;
}): ReactNode {
    const isQueued = session.status === "queued";
    const [isUploadingAsset, setIsUploadingAsset] = useState(false);

    const showHandoff = isQueued && canSendMoreVideos(session);
    const wasQueued = useRef(isQueued);
    const headingRef = useRef<HTMLHeadingElement | null>(null);
    const contextFiles = (
        <SessionFormatAssets
            assets={session.assets}
            format={session.format}
            onUploadingChange={setIsUploadingAsset}
        />
    );

    useEffect(() => {
        if (isQueued && wasQueued.current === false) {
            headingRef.current?.focus();
        }

        wasQueued.current = isQueued;
    }, [isQueued]);

    return (
        <section
            aria-labelledby="session-actions"
            className="grid min-w-0 content-start gap-5 rounded-2xl border border-card-border bg-card p-4 sm:p-5"
        >
            {showHandoff && (
                <QueuedForClaude
                    headingRef={headingRef}
                    notes={session.formatNotes}
                    formatName={session.title}
                />
            )}
            {isQueued && showHandoff === false && (
                <div className="grid gap-3">
                    <h2 id="session-actions" className="text-lg font-bold">
                        Acompanhe as edições
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Conforme ficarem prontas, você pode assistir e baixar cada edição na lista
                        de vídeos.
                    </p>
                    <SessionAdjustments notes={session.formatNotes} />
                </div>
            )}
            {isQueued && isNewBatchFormat(session.format) && (
                <SessionNewBatchButton workspaceId={session.workspaceId} format={session.format} />
            )}
            {isQueued === false && (
                <SessionRequestForm
                    session={session}
                    uploadsRunning={uploadsRunning}
                    isUploadingAsset={isUploadingAsset}
                    contextFiles={contextFiles}
                />
            )}
            {isQueued && contextFiles}
        </section>
    );
}
