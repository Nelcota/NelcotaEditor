import ArrowRightIcon from "~icons/lucide/arrow-right";
import LayersIcon from "~icons/lucide/layers";
import PlusIcon from "~icons/lucide/plus";
import RotateCwIcon from "~icons/lucide/rotate-cw";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { EditHistory } from "#/modules/viral-formats/model/edit-history";
import { myEditHistoryQueryOptions } from "#/modules/viral-formats/model/edit-session-queries";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import { EditLibraryView } from "#/modules/viral-formats/ui/components/edit-library-view";
import { useFinishedEditsAnnouncement } from "#/modules/viral-formats/ui/hooks/use-finished-edits-announcement";
import { AsyncButton } from "#/shared/ui/async-button";
import { Button } from "#/shared/ui/button";
import { EmptyState } from "#/shared/ui/empty-state";
import { Skeleton } from "#/shared/ui/skeleton";
import { ScreenTitle } from "#/shared/ui/screen-title";

const SKELETON_ROW_COUNT = 6;

function EditsLoading(): ReactNode {
    return (
        <div
            role="status"
            className="@container grid gap-6 @3xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] @3xl:gap-10"
        >
            <span className="sr-only">Carregando suas edições</span>
            <div className="grid content-start gap-3">
                <Skeleton className="h-6 w-28 rounded-md" />
                {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
                    <Skeleton key={index} className="h-18 rounded-md" />
                ))}
            </div>
            <Skeleton className="hidden aspect-format-cover w-full max-w-72 rounded-md @3xl:block" />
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
                <Button asChild>
                    <Link to="/formats">
                        Ver os formatos
                        <ArrowRightIcon aria-hidden="true" />
                    </Link>
                </Button>
            }
        />
    );
}

interface EditsContentProps {
    selectedEditId: string | null;
}

function EditsContent({ selectedEditId }: EditsContentProps): ReactNode {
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

    if (history.batches.length === 0 && history.looseEdits.length === 0) {
        return <NoEditsYet />;
    }

    return <EditLibraryView history={history} selectedEditId={selectedEditId} />;
}

function toAllEdits(history: EditHistory | undefined): Array<EditView> | undefined {
    if (history === undefined) {
        return undefined;
    }

    return [...history.batches.flatMap((batch) => batch.edits), ...history.looseEdits];
}

/** Minhas edições: every edit in a list, the picked one playing beside it. */
export function EditsScreen({ selectedEditId }: EditsContentProps): ReactNode {
    const historyQuery = useQuery(myEditHistoryQueryOptions());
    const announcement = useFinishedEditsAnnouncement(toAllEdits(historyQuery.data));

    return (
        <div className="grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-8">
            <p role="status" className="sr-only">
                {announcement}
            </p>
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="grid gap-2">
                    <ScreenTitle eyebrow="Histórico" title="Minhas edições" />
                </div>
                <Button asChild variant="outline">
                    <Link to="/formats">
                        <PlusIcon aria-hidden="true" />
                        Editar novos vídeos
                    </Link>
                </Button>
            </header>
            <EditsContent selectedEditId={selectedEditId} />
        </div>
    );
}
