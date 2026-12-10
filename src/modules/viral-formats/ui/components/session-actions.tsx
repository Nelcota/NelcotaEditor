import { Link } from "@tanstack/react-router";
import { SessionNewBatchButton } from "#/modules/viral-formats/ui/components/session-new-batch-button";
import { useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import type { EditWorkspace, SessionNote } from "#/modules/viral-formats/model/edit-session";
import { isNewBatchFormat } from "#/modules/viral-formats/model/edit-session";
import { countBatchEdits } from "#/modules/viral-formats/model/count-batch-edits";
import { BatchEditProgress } from "#/modules/viral-formats/ui/components/batch-edit-progress";
import { SessionHandoffSteps } from "#/modules/viral-formats/ui/components/session-handoff-steps";
import { SessionFormatAssets } from "#/modules/viral-formats/ui/components/session-format-assets";
import { SessionAdjustments } from "#/modules/viral-formats/ui/components/session-adjustments";
import { SessionRequestForm } from "#/modules/viral-formats/ui/components/session-request-form";
import { Button, textLinkClass } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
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
                    className="text-lg leading-tight font-bold"
                >
                    Continue no seu editor
                </h2>
                <SessionHandoffSteps />
            </div>
            <div className="grid min-w-0 gap-2">
                <p className="rounded-xl border border-card-border bg-background p-3 text-sm">
                    {request}
                </p>
                <CopyTextButton text={request} label="Copiar pedido" size="lg" className="w-full" />
                <Button asChild variant="outline" size="lg">
                    <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">
                        Abrir editor
                    </a>
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">
                Precisa de ajuda?{" "}
                <Link to="/claude" className={cn(textLinkClass, "text-xs")}>
                    Ver conexão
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
                <div className="grid gap-4">
                    <h2 id="session-actions" className="text-lg font-bold">
                        Acompanhe as edições
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Conforme ficarem prontas, você pode assistir e baixar cada edição na lista
                        de vídeos.
                    </p>
                    <BatchEditProgress counts={countBatchEdits(session)} />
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
