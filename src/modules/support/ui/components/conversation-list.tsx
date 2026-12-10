import RotateCwIcon from "~icons/lucide/rotate-cw";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useDeferredValue, useState } from "react";
import type { ReactNode } from "react";
import { myTicketsQueryOptions } from "#/modules/support/model/support-queries";
import { ConversationListRow } from "#/modules/support/ui/components/conversation-list-row";
import { AsyncButton } from "#/shared/ui/async-button";
import { SearchField } from "#/shared/ui/search-field";
import { Skeleton } from "#/shared/ui/skeleton";

const SKELETON_ROW_COUNT = 4;

function ConversationsLoading(): ReactNode {
    return (
        <div role="status" className="grid gap-2">
            <span className="sr-only">Carregando suas conversas</span>
            {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
                <Skeleton key={index} className="h-20 w-full rounded-xl" />
            ))}
        </div>
    );
}

function ConversationsLoadError({ onRetry }: { onRetry: () => Promise<unknown> }): ReactNode {
    return (
        <div className="grid gap-3 p-3">
            <p className="text-sm text-muted-foreground">
                Não foi possível carregar suas conversas. Confira sua conexão.
            </p>
            <AsyncButton variant="secondary" onAction={onRetry}>
                <RotateCwIcon aria-hidden="true" />
                Tentar de novo
            </AsyncButton>
        </div>
    );
}

/** The inbox's left column: search, the conversations by latest activity, and more on demand. */
export function ConversationList(): ReactNode {
    const [search, setSearch] = useState("");
    // Typing stays responsive; the list follows once the text settles.
    const query = useDeferredValue(search.trim());
    const ticketsQuery = useInfiniteQuery({
        ...myTicketsQueryOptions(query),
        placeholderData: keepPreviousData,
    });
    const pages = ticketsQuery.data?.pages ?? [];
    const tickets = pages.flatMap((page) => page.rows);

    return (
        <nav aria-label="Suas conversas" className="grid grid-cols-1 content-start gap-3">
            <SearchField
                label="Buscar nas suas conversas"
                placeholder="Buscar"
                value={search}
                onValueChange={setSearch}
            />
            {ticketsQuery.isPending === true && <ConversationsLoading />}
            {ticketsQuery.isError === true && pages.length === 0 && (
                <ConversationsLoadError onRetry={() => ticketsQuery.refetch()} />
            )}
            {ticketsQuery.isSuccess === true && tickets.length === 0 && query.length === 0 && (
                <p className="p-3 text-sm text-muted-foreground">Nenhuma conversa ainda.</p>
            )}
            {ticketsQuery.isSuccess === true && tickets.length === 0 && query.length > 0 && (
                <p role="status" className="p-3 text-sm text-muted-foreground">
                    Nenhuma conversa com “{query}”.
                </p>
            )}
            {tickets.length > 0 && (
                <ul className="grid grid-cols-1 gap-1">
                    {tickets.map((ticket) => (
                        <ConversationListRow key={ticket.id} ticket={ticket} />
                    ))}
                </ul>
            )}
            {ticketsQuery.isFetchNextPageError === true && (
                <p role="alert" className="px-3 text-sm text-destructive">
                    Não foi possível carregar mais conversas. Tente de novo.
                </p>
            )}
            {ticketsQuery.hasNextPage === true && (
                <AsyncButton variant="secondary" onAction={() => ticketsQuery.fetchNextPage()}>
                    Carregar mais conversas
                </AsyncButton>
            )}
        </nav>
    );
}
