import type { ReactNode } from "react";
import { StudioFrame } from "#/modules/studio/ui/components/studio-frame";
import { Skeleton } from "#/shared/ui/skeleton";

interface StudioLoadingProps {
    videoId: string;
    clipId: string | undefined;
}

/** The editor's outline while its code or the clip's state is still on the way. */
export function StudioLoading({ videoId, clipId }: StudioLoadingProps): ReactNode {
    return (
        <StudioFrame videoId={videoId} clipId={clipId} isFilling={true}>
            <div
                role="status"
                aria-busy="true"
                className="grid grid-cols-[minmax(0,1fr)] gap-px @4xl/studio:h-full @4xl/studio:grid-cols-[400px_minmax(0,1fr)]"
            >
                <span className="sr-only">Carregando o Studio</span>
                <Skeleton className="order-last h-80 rounded-none @4xl/studio:order-none @4xl/studio:h-full" />
                <Skeleton className="h-[min(46dvh,520px)] rounded-none @4xl/studio:h-full" />
            </div>
        </StudioFrame>
    );
}
