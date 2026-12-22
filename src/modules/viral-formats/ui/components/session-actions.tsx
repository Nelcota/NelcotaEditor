import { Link } from "@tanstack/react-router";
import { SessionNewBatchButton } from "#/modules/viral-formats/ui/components/session-new-batch-button";
import { useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import CircleCheckIcon from "~icons/lucide/circle-check";
import type { EditWorkspace } from "#/modules/viral-formats/model/edit-session";
import { isNewBatchFormat } from "#/modules/viral-formats/model/edit-session";
import { SessionEditTracking } from "#/modules/viral-formats/ui/components/session-edit-tracking";
import { SessionHandoffSteps } from "#/modules/viral-formats/ui/components/session-handoff-steps";
import { SessionFormatAssets } from "#/modules/viral-formats/ui/components/session-format-assets";
import { SessionAdjustments } from "#/modules/viral-formats/ui/components/session-adjustments";
import { SessionRequestForm } from "#/modules/viral-formats/ui/components/session-request-form";
import { countBatchEdits } from "#/modules/viral-formats/model/count-batch-edits";
import { BatchEditProgress } from "#/modules/viral-formats/ui/components/batch-edit-progress";
import { Spinner } from "#/shared/ui/spinner";
import { textLinkClass } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
import { CopyTextButton } from "#/shared/ui/copy-text-button";

/** Stays in place while the text changes, so a screen reader hears the editor take the batch. */
function HandoffStatus({ isReceived }: { isReceived: boolean }): ReactNode {
    if (isReceived === true) {
        return (
            <p role="status" className="flex items-center gap-2.5 text-sm">
                <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0 text-success" />
                Ele está editando. Cada vídeo aparece aqui quando ficar pronto.
            </p>
        );
    }

    return (
        <p role="status" className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <Spinner className="size-4 shrink-0" />
            Esperando o seu editor receber o pedido. Esta página atualiza sozinha.
        </p>
    );
}

function RequestToCopy({ request }: { request: string }): ReactNode {
    return (
        <div className="grid min-w-0 gap-2">
            <p className="rounded-xl border border-card-border bg-background p-3 text-sm">
                {request}
            </p>
            <CopyTextButton
                text={request}
                label="Copiar pedido"
                variant="default"
                size="lg"
                className="w-full"
            />
        </div>
    );
}

/** After the batch is sent: the request to copy, then word that the editor took it. */
function QueuedForEditor({
    headingRef,
    session,
}: {
    headingRef: RefObject<HTMLHeadingElement | null>;
    session: EditWorkspace;
}): ReactNode {
    const request = `Edite o lote “${session.batchTitle}” do Editor Oculto com o estilo e os ajustes salvos.`;
    if (session.stage === "preparing") {
        return (
            <div className="grid gap-3">
                <h2
                    id="session-actions"
                    ref={headingRef}
                    tabIndex={-1}
                    className="text-lg font-bold"
                >
                    {session.batchTitle}
                </h2>
                <p
                    role="status"
                    className="flex items-center gap-2.5 text-sm text-muted-foreground"
                >
                    <Spinner className="size-4 shrink-0" />
                    Assim que a transcrição terminar, o pedido vai aparecer aqui.
                </p>
            </div>
        );
    }

    const isReceived = session.stage !== "send";
    let heading = "Envie o pedido ao seu editor";

    if (isReceived === true) {
        heading = "Seu editor recebeu o pedido";
    }

    return (
        <div className="grid gap-4">
            <h2
                ref={headingRef}
                tabIndex={-1}
                id="session-actions"
                className="text-lg leading-tight font-bold"
            >
                {heading}
            </h2>
            {isReceived === false && <SessionHandoffSteps />}
            <HandoffStatus isReceived={isReceived} />
            {isReceived === true && <BatchEditProgress counts={countBatchEdits(session)} />}
            {isReceived === true && (
                <p className="text-sm text-muted-foreground">
                    Nada mudou depois de alguns minutos? Envie o pedido de novo.
                </p>
            )}
            <RequestToCopy request={request} />
            <p className="text-xs text-muted-foreground">
                Precisa de ajuda?{" "}
                <Link to="/claude" className={cn(textLinkClass, "text-xs")}>
                    Ver conexão
                </Link>
            </p>
            <SessionAdjustments notes={session.formatNotes} />
        </div>
    );
}

/** A failed edit sends its video back to the editor, so it counts as not edited yet. */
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
            {showHandoff && <QueuedForEditor headingRef={headingRef} session={session} />}
            {isQueued && showHandoff === false && <SessionEditTracking session={session} />}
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
