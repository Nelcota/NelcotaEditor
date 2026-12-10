import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { toFormatName } from "#/modules/viral-formats/model/edit-session";
import type { ShelfEdit } from "#/modules/viral-formats/model/edit-shelves";
import { toEditFileUrl } from "#/modules/viral-formats/model/edit-view";
import { EditStatusBadge } from "#/modules/viral-formats/ui/components/edit-status-badge";
import { Button } from "#/shared/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "#/shared/ui/dialog";
import { DownloadLink } from "#/shared/ui/download-link";
import { VerticalClipPlayer } from "#/shared/ui/media-player/vertical-clip-player";

function OpenBatchLink({ item }: { item: ShelfEdit }): ReactNode {
    const batch = item.batch;

    if (batch === null) {
        return null;
    }

    return (
        <Button asChild variant="outline">
            <Link
                to="/edits/$sessionId"
                params={{ sessionId: batch.workspaceId }}
                search={{ batch: batch.id }}
            >
                Abrir lote
            </Link>
        </Button>
    );
}

function FinishedEdit({ item }: { item: ShelfEdit }): ReactNode {
    const edit = item.edit;
    const fileUrl = toEditFileUrl(edit.id);

    return (
        <>
            <VerticalClipPlayer
                label={`Edição: ${edit.title}`}
                fileUrl={fileUrl}
                posterUrl={item.posterUrl ?? undefined}
                frameClassName="mx-auto max-w-64"
            />
            <div className="flex flex-wrap gap-3">
                <DownloadLink href={`${fileUrl}?download=1`} label="Baixar vídeo" />
                <OpenBatchLink item={item} />
            </div>
        </>
    );
}

function UnfinishedEdit({ item }: { item: ShelfEdit }): ReactNode {
    const edit = item.edit;

    return (
        <div className="grid justify-items-start gap-3">
            <EditStatusBadge status={edit.status} />
            {edit.errorMessage !== null && (
                <p className="text-meta text-destructive">{edit.errorMessage}</p>
            )}
            <OpenBatchLink item={item} />
        </div>
    );
}

function PreviewContent({ item }: { item: ShelfEdit }): ReactNode {
    const edit = item.edit;
    const batch = item.batch;
    const source = batch?.title ?? "Feita direto no seu editor";

    return (
        <DialogContent className="max-w-sm">
            <DialogHeader>
                <DialogTitle className="[overflow-wrap:anywhere]">{edit.title}</DialogTitle>
                <DialogDescription>
                    {toFormatName(edit.format)} · {source}
                </DialogDescription>
            </DialogHeader>
            {edit.status === "done" && <FinishedEdit item={item} />}
            {edit.status !== "done" && <UnfinishedEdit item={item} />}
        </DialogContent>
    );
}

interface EditPreviewDialogProps {
    item: ShelfEdit | null;
    onClose: () => void;
}

/** The edit playing at its real shape, with saving it as the main action. */
export function EditPreviewDialog({ item, onClose }: EditPreviewDialogProps): ReactNode {
    return (
        <Dialog
            open={item !== null}
            onOpenChange={(isOpen) => {
                if (isOpen === false) {
                    onClose();
                }
            }}
        >
            {item !== null && <PreviewContent item={item} />}
        </Dialog>
    );
}
