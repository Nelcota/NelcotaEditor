import ArrowRightIcon from "~icons/lucide/arrow-right";
import LayersIcon from "~icons/lucide/layers";
import RotateCwIcon from "~icons/lucide/rotate-cw";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { EditHistory } from "#/modules/viral-formats/model/edit-history";
import { myEditHistoryQueryOptions } from "#/modules/viral-formats/model/edit-session-queries";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import { EditBatchTimeline } from "#/modules/viral-formats/ui/components/edit-batch-timeline";
import { EditList } from "#/modules/viral-formats/ui/components/edit-list";
import { useFinishedEditsAnnouncement } from "#/modules/viral-formats/ui/hooks/use-finished-edits-announcement";
import { AsyncButton } from "#/shared/ui/async-button";
import { Button } from "#/shared/ui/button";
import { EmptyState } from "#/shared/ui/empty-state";
import { Skeleton } from "#/shared/ui/skeleton";

const SKELETON_ROW_COUNT = 3;

function EditsLoading(): ReactNode {
    return (
        <div role="status" className="grid gap-3">
            <span className="sr-only">Carregando suas edições</span>
            {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
                <Skeleton key={index} className="h-20 w-full rounded-2xl" />
            ))}
        </div>
    );
}

function NoEditsYet(): ReactNode {
    return (
        <EmptyState
            art={<LayersIcon aria-hidden="true" className="size-10 text-primary-ink" />}
            title="Você ainda não editou nenhum vídeo"
            description="Escolha um formato e suba seus vídeos brutos."
            action={
                <Button asChild className="font-bold">
                    <Link to="/formats">
                        Ver os formatos
                        <ArrowRightIcon aria-hidden="true" className="size-4" />
                    </Link>
                </Button>
            }
        />
    );
}

function EditsSections({ history }: { history: EditHistory }): ReactNode {
    const { batches, looseEdits } = history;

    if (batches.length === 0 && looseEdits.length === 0) {
        return <NoEditsYet />;
    }

    return (
        <div className="grid gap-8">
            {batches.length > 0 && (
                <section aria-labelledby="edit-batches" className="grid gap-3">
                    <h2 id="edit-batches" className="text-lg font-bold">
                        Lotes
                    </h2>
                    <EditBatchTimeline batches={batches} />
                </section>
            )}
            {looseEdits.length > 0 && (
                <section aria-labelledby="loose-edits" className="grid gap-3">
                    <h2 id="loose-edits" className="text-lg font-bold">
                        Feitas direto no Claude
                    </h2>
                    <EditList edits={looseEdits} />
                </section>
            )}
        </div>
    );
}

function EditsContent(): ReactNode {
    const historyQuery = useQuery(myEditHistoryQueryOptions());
    const history = historyQuery.data;

    if (historyQuery.isError === true && history === undefined) {
        return (
            <div className="grid justify-items-start gap-3">
                <p className="text-muted-foreground">
                    Não foi possível carregar suas edições. Confira sua conexão.
                </p>
                <AsyncButton
                    variant="secondary"
                    onAction={async () => {
                        await historyQuery.refetch();
                    }}
                >
                    <RotateCwIcon aria-hidden="true" />
                    Tentar de novo
                </AsyncButton>
            </div>
        );
    }

    if (history === undefined) {
        return <EditsLoading />;
    }

    return <EditsSections history={history} />;
}

function toAllEdits(history: EditHistory | undefined): Array<EditView> | undefined {
    if (history === undefined) {
        return undefined;
    }

    return [...history.batches.flatMap((batch) => batch.edits), ...history.looseEdits];
}

/** Minhas edições: each batch with what the person's Claude edited from it, while and after. */
export function EditsScreen(): ReactNode {
    const historyQuery = useQuery(myEditHistoryQueryOptions());
    const announcement = useFinishedEditsAnnouncement(toAllEdits(historyQuery.data));

    return (
        <div className="grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-8">
            <p role="status" className="sr-only">
                {announcement}
            </p>
            <header className="grid max-w-2xl gap-2">
                <p className="text-xs font-bold tracking-eyebrow text-primary-ink uppercase">
                    Histórico
                </p>
                <h1 className="text-title font-extrabold tracking-[-0.02em] sm:text-4xl">
                    Minhas edições
                </h1>
                <p className="max-w-xl text-pretty text-muted-foreground">
                    Cada lote com os vídeos que saíram dele, do mais novo ao mais antigo.
                </p>
            </header>
            <EditsContent />
        </div>
    );
}
