import type { ReactNode } from "react";
import type { PendingUpload } from "#/modules/viral-formats/ui/hooks/use-batch-upload";
import { textLinkClass } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
import { Progress } from "#/shared/ui/progress";

interface PendingUploadCardProps {
    upload: PendingUpload;
    onDismiss: () => void;
}

/** A file still on its way to storage, or the reason it did not get there. */
export function PendingUploadCard({ upload, onDismiss }: PendingUploadCardProps): ReactNode {
    const errorMessage = upload.errorMessage;

    return (
        <li className="grid min-w-0 content-start gap-2">
            <div className="grid aspect-clip-card place-items-center rounded-xl border border-dashed border-card-border p-4">
                {errorMessage === null && (
                    <div className="grid w-full gap-2 text-center">
                        <span className="text-sm font-bold tabular-nums">{upload.percent}%</span>
                        <Progress value={upload.percent} aria-label={`Enviando ${upload.name}`} />
                    </div>
                )}
                {errorMessage !== null && (
                    <p role="alert" className="text-center text-sm text-destructive">
                        {errorMessage}
                    </p>
                )}
            </div>
            <p className="text-sm font-bold [overflow-wrap:anywhere]">{upload.name}</p>
            {errorMessage !== null && (
                <button
                    type="button"
                    onClick={onDismiss}
                    className={cn(textLinkClass, "justify-self-start text-meta")}
                >
                    Dispensar
                </button>
            )}
        </li>
    );
}
