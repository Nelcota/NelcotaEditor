import ArrowLeftIcon from "~icons/lucide/arrow-left";
import RotateCwIcon from "~icons/lucide/rotate-cw";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { SessionBatchHistory } from "#/modules/viral-formats/ui/components/session-batch-history";
import type { ReactNode } from "react";
import type { EditWorkspace } from "#/modules/viral-formats/model/edit-session";
import { editSessionQueryOptions } from "#/modules/viral-formats/model/edit-session-queries";
import { EditSessionStatusBadge } from "#/modules/viral-formats/ui/components/edit-session-status-badge";
import { SessionActions } from "#/modules/viral-formats/ui/components/session-actions";
import { SessionVideos } from "#/modules/viral-formats/ui/components/session-videos";
import { useBatchUpload } from "#/modules/viral-formats/ui/hooks/use-batch-upload";
import type { UploadFormatVideo } from "#/modules/viral-formats/ui/hooks/use-batch-upload";
import { AsyncButton } from "#/shared/ui/async-button";
import { Button } from "#/shared/ui/button";
import { Skeleton } from "#/shared/ui/skeleton";
import { RefreshNotice } from "#/shared/ui/refresh-notice";

interface EditSessionScreenProps {
    sessionId: string;
    batchId?: string | undefined;
    /** From the videos module, which owns uploads; the route passes it in. */
    uploadVideo: UploadFormatVideo;
    deleteVideo: (videoId: string) => Promise<void>;
}

function SessionHeader({ session }: { session: EditWorkspace }): ReactNode {
    return (
        <header className="grid min-w-0 justify-items-start gap-3">
            <Button
                asChild
                variant="ghost"
                size="lg"
                className="h-auto min-h-11 max-w-full text-muted-foreground whitespace-normal has-[>svg]:ps-0"
            >
                <Link to="/edits">
                    <ArrowLeftIcon aria-hidden="true" viewBox="4 0 24 24" />
                    Minhas edições
                </Link>
            </Button>
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
                <h1 className="text-title font-extrabold tracking-title">{session.title}</h1>
                <div role="status">
                    <EditSessionStatusBadge stage={session.stage} />
                </div>
            </div>
        </header>
    );
}

function SessionLoaded(props: EditSessionScreenProps & { session: EditWorkspace }): ReactNode {
    const { session, uploadVideo, deleteVideo } = props;
    const { pending, addFiles, dismiss } = useBatchUpload({
        sessionId: session.id,
        videoCount: session.videos.length,
        uploadVideo,
        deleteVideo,
    });
    const uploadsRunning = pending.filter((upload) => upload.errorMessage === null).length;

    return (
        <div className="@container/session grid min-w-0 grid-cols-1 gap-8 wrap-anywhere">
            <SessionHeader session={session} />
            <div className="grid min-w-0 gap-5 @4xl/session:grid-cols-[minmax(0,1fr)_20rem]">
                <SessionVideos
                    session={session}
                    pending={pending}
                    uploadsRunning={uploadsRunning}
                    onFiles={addFiles}
                    onDismiss={dismiss}
                    deleteVideo={deleteVideo}
                />
                <SessionActions session={session} uploadsRunning={uploadsRunning} />
            </div>
            <SessionBatchHistory workspace={session} />
        </div>
    );
}

/** One batch for a format: the raw videos going in, the adjustments, and sending it to Claude. */
export function EditSessionScreen(props: EditSessionScreenProps): ReactNode {
    const sessionQuery = useQuery(editSessionQueryOptions(props.sessionId, props.batchId));
    const session = sessionQuery.data;

    if (sessionQuery.isError === true && session === undefined) {
        return (
            <div className="grid justify-items-start gap-3">
                <p className="text-muted-foreground">
                    Não foi possível carregar esta edição. Confira sua conexão.
                </p>
                <AsyncButton variant="secondary" onAction={() => sessionQuery.refetch()}>
                    <RotateCwIcon aria-hidden="true" />
                    Tentar de novo
                </AsyncButton>
            </div>
        );
    }

    // The loader answers a missing batch with the 404 page; null here means it went while open.
    if (session === null) {
        return <SessionGone />;
    }

    if (session === undefined) {
        return <Skeleton className="h-96 w-full rounded-2xl" />;
    }

    return (
        <>
            {sessionQuery.isRefetchError === true && (
                <RefreshNotice
                    message="Não foi possível atualizar o lote. Os últimos dados continuam visíveis."
                    onRetry={() => sessionQuery.refetch()}
                />
            )}
            <SessionLoaded key={session.id} {...props} session={session} />
        </>
    );
}

function SessionGone(): ReactNode {
    return (
        <div className="grid justify-items-start gap-3">
            <h1 className="text-title font-extrabold tracking-title">Edição não encontrada</h1>
            <p className="text-muted-foreground">Esta edição foi excluída.</p>
            <Button asChild variant="secondary" size="lg">
                <Link to="/edits">Ver minhas edições</Link>
            </Button>
        </div>
    );
}
