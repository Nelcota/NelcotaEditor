import type { ReactNode } from "react";
import RotateCwIcon from "~icons/lucide/rotate-cw";
import { EmptyState } from "#/shared/ui/empty-state";
import { Skeleton } from "#/shared/ui/skeleton";
import { STAGE_CREW } from "#/modules/videos/model/stage-crew";
import { Mascot } from "#/shared/ui/mascot";
import { AsyncButton } from "#/shared/ui/async-button";

const CREW_CARD_COUNT = 4;

/** The board's own shape (crew cards, time and failures, best clips, chart), so nothing jumps. */
export function OverviewLoading(): ReactNode {
    return (
        <div role="status" className="@container">
            <span className="sr-only">Carregando o painel</span>
            <div className="grid gap-8">
                <div className="grid gap-3">
                    <Skeleton className="h-6 w-64 max-w-full" />
                    <div className="grid gap-3 @lg:grid-cols-2 @4xl:grid-cols-4">
                        {Array.from({ length: CREW_CARD_COUNT }, (_, index) => (
                            <Skeleton key={index} className="h-62 rounded-2xl" />
                        ))}
                    </div>
                </div>
                <Skeleton className="h-29.5 rounded-2xl" />
                <Skeleton className="h-120 rounded-2xl @2xl:h-150" />
                <Skeleton className="h-102.5 rounded-2xl" />
            </div>
        </div>
    );
}

export function OverviewLoadError({ onRetry }: { onRetry: () => Promise<unknown> }) {
    return (
        <EmptyState
            art={<Mascot index={STAGE_CREW.failed} className="size-14" />}
            title="Não foi possível carregar o painel"
            description="Seus vídeos e cortes continuam salvos; só os números não vieram. Tente de novo."
            action={
                <AsyncButton variant="secondary" onAction={onRetry}>
                    <RotateCwIcon aria-hidden="true" />
                    Tentar de novo
                </AsyncButton>
            }
        />
    );
}
