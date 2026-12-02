import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { claudeConnectionQueryOptions } from "#/modules/auth/model/claude-connection-queries";
import { Button } from "#/shared/ui/button";
import { ClaudeLogo } from "#/shared/ui/claude-logo";
import { SettingsRow } from "#/shared/ui/settings-row";

export function ClaudeIntegrationRow(): ReactNode {
    const { data: connection, isError } = useQuery(claudeConnectionQueryOptions());
    let description = "Verificando conexão…";

    if (connection?.connectedAt === null) {
        description = "Conecte o Claude para editar em Formatos Virais.";
    }

    if (typeof connection?.connectedAt === "string") {
        description = "Conectado a Formatos Virais.";
    }

    if (connection === undefined && isError === true) {
        description = "Não foi possível verificar a conexão.";
    }

    return (
        <SettingsRow
            label="Claude"
            description={description}
            art={<ClaudeLogo className="size-6" />}
        >
            <Button asChild variant="outline">
                <Link to="/claude" aria-label="Gerenciar integração com Claude">
                    Gerenciar
                </Link>
            </Button>
        </SettingsRow>
    );
}
