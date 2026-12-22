import type { ReactNode } from "react";
import { AsyncButton } from "#/shared/ui/async-button";

interface RefreshNoticeProps {
    message: string;
    onRetry: () => Promise<unknown>;
}

export function RefreshNotice({ message, onRetry }: RefreshNoticeProps): ReactNode {
    return (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-4 py-2 text-sm wrap-anywhere">
            <p role="alert">{message}</p>
            <AsyncButton
                variant="link"
                className="h-auto min-h-11 max-w-full whitespace-normal"
                onAction={onRetry}
            >
                Tentar de novo
            </AsyncButton>
        </div>
    );
}
