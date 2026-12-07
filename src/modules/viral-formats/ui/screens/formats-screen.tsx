import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { claudeConnectionQueryOptions } from "#/modules/auth/model/claude-connection-queries";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import { FormatShowcase } from "#/modules/viral-formats/ui/components/format-showcase";
import { FormatStrip } from "#/modules/viral-formats/ui/components/format-strip";
import { Button } from "#/shared/ui/button";

interface FormatsScreenProps {
    /** The format id from the URL; null or unknown shows the first format. */
    shownFormatId: string | null;
    /** Belongs to billing, so the route passes it in. */
    subscriptionPanel: ReactNode;
}

/** Formatos Virais: one format on show with its example, and every format below to switch to. */
export function FormatsScreen({ shownFormatId, subscriptionPanel }: FormatsScreenProps): ReactNode {
    const connectionQuery = useQuery(claudeConnectionQueryOptions());
    const shown = VIRAL_FORMATS.find((format) => format.id === shownFormatId) ?? VIRAL_FORMATS[0];
    const isClaudeConnected = typeof connectionQuery.data?.connectedAt === "string";

    if (shown === undefined) {
        throw new Error("Formatos Virais needs at least one format");
    }

    return (
        <div className="@container/formats grid grid-cols-[minmax(0,1fr)] gap-6">
            <header className="grid max-w-2xl gap-2">
                <p className="text-xs font-bold tracking-eyebrow text-primary-ink uppercase">
                    Editor Oculto
                </p>
                <h1 className="text-title font-extrabold tracking-[-0.02em] sm:text-4xl">
                    Formatos Virais
                </h1>
                <p className="max-w-xl text-pretty text-muted-foreground">
                    Escolha o formato e veja o exemplo antes de mandar seus vídeos.
                </p>
                <Button asChild variant="outline" className="justify-self-start md:hidden">
                    <Link to="/lessons">Aulas</Link>
                </Button>
            </header>
            <FormatShowcase format={shown} isClaudeConnected={isClaudeConnected} />
            <FormatStrip shownId={shown.id} isClaudeConnected={isClaudeConnected} />
            {subscriptionPanel}
        </div>
    );
}
