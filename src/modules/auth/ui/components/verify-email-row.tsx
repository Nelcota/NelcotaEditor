import { useMutation } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { authClient } from "#/modules/auth/client/auth-client";
import { runAuthRequest } from "#/modules/auth/client/run-auth-request";
import { Button } from "#/shared/ui/button";
import { SettingsRow } from "#/shared/ui/settings-row";

export function VerifyEmailRow({ email }: { email: string }): ReactNode {
    const sendVerification = useMutation({
        mutationFn: async (): Promise<string | null> =>
            await runAuthRequest(() =>
                authClient.sendVerificationEmail({ email, callbackURL: "/account" }),
            ),
    });
    const { data: message, isPending } = sendVerification;

    return (
        <SettingsRow
            label="Confirmação de email"
            description={
                <>
                    Confirme para vincular compras ou convites feitos com este email.
                    <span role="status" className="block">
                        {message === null && "Link enviado. Confira seu email."}
                        {typeof message === "string" && (
                            <span className="text-destructive">{message}</span>
                        )}
                    </span>
                </>
            }
        >
            <Button
                type="button"
                variant="secondary"
                onClick={() => sendVerification.mutate()}
                isLoading={isPending}
                loadingLabel="Enviando link…"
            >
                Enviar link de confirmação
            </Button>
        </SettingsRow>
    );
}
