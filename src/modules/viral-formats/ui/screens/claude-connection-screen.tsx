import RotateCwIcon from "~icons/lucide/rotate-cw";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { claudeConnectionQueryOptions } from "#/modules/auth/model/claude-connection-queries";
import type { ClaudeConnection } from "#/modules/auth/model/claude-connection";
import { ClaudeConnectSteps } from "#/modules/viral-formats/ui/components/claude-connect-steps";
import { ClaudeConnectedCard } from "#/modules/viral-formats/ui/components/claude-connected-card";
import { useClaudeConnectedAnnouncement } from "#/modules/viral-formats/ui/hooks/use-claude-connected-announcement";
import { AsyncButton } from "#/shared/ui/async-button";
import { BrandMark } from "#/shared/ui/brand-logo";
import PlugIcon from "~icons/lucide/plug";
import { cn } from "#/shared/ui/cn";
import { Skeleton } from "#/shared/ui/skeleton";
import { ScreenTitle } from "#/shared/ui/screen-title";

/** The two marks joined by a line: dashed while waiting, solid once Claude is in. */
function ConnectionPicture({ isConnected }: { isConnected: boolean }): ReactNode {
    return (
        <div
            aria-hidden="true"
            className="flex min-w-0 items-center justify-center gap-2 rounded-2xl border border-card-border bg-card px-2 @sm:gap-4 @sm:px-6 py-12"
        >
            <span className="grid size-16 min-w-0 place-items-center rounded-2xl bg-secondary">
                <BrandMark className="h-6 max-w-full" />
            </span>
            <span
                className={cn(
                    "h-0.5 w-16 rounded-full border-t-2 border-dashed border-foreground/25",
                    isConnected === true && "border-solid border-success",
                )}
            />
            <span className="grid size-16 min-w-0 place-items-center rounded-2xl bg-secondary">
                <PlugIcon aria-hidden="true" className="size-9 max-w-full" />
            </span>
        </div>
    );
}

function ConnectionPanel({ connection }: { connection: ClaudeConnection }): ReactNode {
    const connectedAt = connection.connectedAt;

    if (connectedAt !== null) {
        return <ClaudeConnectedCard connectedAt={connectedAt} />;
    }

    return <ClaudeConnectSteps mcpUrl={connection.mcpUrl} />;
}

function ConnectionLoadError({ onRetry }: { onRetry: () => Promise<unknown> }): ReactNode {
    return (
        <div className="grid justify-items-start gap-3">
            <p className="text-muted-foreground">
                Não foi possível ver se o seu editor está conectado. Confira sua conexão.
            </p>
            <AsyncButton variant="secondary" onAction={onRetry}>
                <RotateCwIcon aria-hidden="true" />
                Tentar de novo
            </AsyncButton>
        </div>
    );
}

export function ClaudeConnectionScreen(): ReactNode {
    const connectionQuery = useQuery(claudeConnectionQueryOptions());
    const connection = connectionQuery.data;
    const connectedAt = connection?.connectedAt ?? null;
    const announcement = useClaudeConnectedAnnouncement(connection);

    return (
        <div className="@container grid grid-cols-[minmax(0,1fr)] gap-8">
            <p role="status" className="sr-only">
                {announcement}
            </p>
            <header className="grid max-w-2xl gap-2">
                <ScreenTitle eyebrow="Integrações" title="Conecte o seu editor" />
                <p className="max-w-xl text-pretty text-muted-foreground">
                    Os Formatos Virais usam o seu editor para editar os vídeos. Você conecta uma vez
                    e pronto. Os Cortes funcionam mesmo sem essa etapa.
                </p>
            </header>
            <div className="grid grid-cols-1 items-start gap-6 @4xl:grid-cols-2">
                <ConnectionPicture isConnected={connectedAt !== null} />
                <section
                    aria-labelledby="how-to-connect"
                    className="grid grid-cols-1 gap-4 rounded-2xl border border-card-border bg-card p-4 sm:p-6"
                >
                    <h2 id="how-to-connect" className="text-lg font-bold">
                        Como conectar
                    </h2>
                    {connection === undefined && connectionQuery.isError === false && (
                        <Skeleton className="h-56 w-full rounded-xl" />
                    )}
                    {connection === undefined && connectionQuery.isError === true && (
                        <ConnectionLoadError onRetry={() => connectionQuery.refetch()} />
                    )}
                    {connection !== undefined && <ConnectionPanel connection={connection} />}
                </section>
            </div>
        </div>
    );
}
