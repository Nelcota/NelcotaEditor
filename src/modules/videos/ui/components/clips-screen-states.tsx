import type { ReactNode } from "react";
import RotateCwIcon from "~icons/lucide/rotate-cw";
import ScissorsIcon from "~icons/lucide/scissors";
import { StageCrewMascot } from "#/modules/videos/ui/components/stage-crew-mascot";
import { Button } from "#/shared/ui/button";
import { EmptyState } from "#/shared/ui/empty-state";
import { Skeleton } from "#/shared/ui/skeleton";
import { useTrackPromise } from "#/shared/ui/use-track-promise";

/** Lines under Maiores notas, about one laptop screen. */
const SKELETON_LINE_COUNT = 5;
const HIGHLIGHT_SKELETON_IDS = ["first", "second", "third"];

function HighlightSkeleton(): ReactNode {
    return (
        <li className="grid min-w-0 content-start gap-3">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="aspect-[9/16] w-full" />
            <Skeleton className="h-6 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-10 w-full rounded-xl" />
        </li>
    );
}

function ClipLineSkeleton(): ReactNode {
    return (
        <li className="flex items-center gap-3 py-2.5">
            <Skeleton className="size-10 rounded-full" />
            <div className="grid flex-1 gap-1">
                <Skeleton className="h-5 w-3/5" />
                <Skeleton className="h-4 w-2/5" />
            </div>
            <Skeleton className="h-10 w-28 rounded-xl" />
        </li>
    );
}

/** The library's search, Maiores notas and lines, drawn empty, so nothing jumps when the clips arrive. */
export function ClipsLoading(): ReactNode {
    return (
        <div role="status" className="grid grid-cols-[minmax(0,1fr)] gap-8">
            <span className="sr-only">Carregando cortes</span>
            <Skeleton aria-hidden="true" className="h-10 w-full rounded-xl sm:w-72" />
            <div aria-hidden="true" className="grid gap-4">
                <Skeleton className="h-7 w-36" />
                <ul className="grid gap-8 sm:grid-cols-3 sm:gap-6">
                    {HIGHLIGHT_SKELETON_IDS.map((id) => (
                        <HighlightSkeleton key={id} />
                    ))}
                </ul>
            </div>
            <ul aria-hidden="true" className="divide-y divide-border">
                {Array.from({ length: SKELETON_LINE_COUNT }, (_, index) => (
                    <ClipLineSkeleton key={index} />
                ))}
            </ul>
        </div>
    );
}

/** The first failure plus a retry that failed too: the next press reloads the page instead. */
const FAILURES_BEFORE_RELOAD = 2;

interface ClipsLoadErrorProps {
    /** Failed loads so far, from the query itself, so it survives the loading screen in between. */
    errorCount: number;
    onRetry: () => Promise<unknown>;
}

export function ClipsLoadError({ errorCount, onRetry }: ClipsLoadErrorProps): ReactNode {
    const track = useTrackPromise();
    return (
        <EmptyState
            art={<StageCrewMascot status="failed" className="size-14" />}
            title="Não foi possível carregar seus cortes"
            description="Seus vídeos e cortes continuam salvos."
            action={
                <Button
                    variant="secondary"
                    onClick={() => {
                        // Still failing after a retry: a fresh page clears whatever got stuck.
                        if (errorCount >= FAILURES_BEFORE_RELOAD) {
                            window.location.reload();
                            return;
                        }

                        track(onRetry());
                    }}
                >
                    <RotateCwIcon aria-hidden="true" />
                    Tentar de novo
                </Button>
            }
        />
    );
}

export function NoClipsYet({ onMakeClips }: { onMakeClips: () => void }): ReactNode {
    return (
        <EmptyState
            art={<StageCrewMascot status="rendering" className="size-14" />}
            title="Nenhum corte pronto ainda"
            description="Gere cortes de um vídeo longo. Eles aparecem aqui assim que ficam prontos."
            action={
                <Button className="font-bold" onClick={onMakeClips}>
                    <ScissorsIcon aria-hidden="true" />
                    Gerar cortes
                </Button>
            }
        />
    );
}
