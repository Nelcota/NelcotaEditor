import ArrowRightIcon from "~icons/lucide/arrow-right";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SUBSCRIPTION_CHECKOUT_URL } from "#/modules/billing/model/subscription-plan";
import { myEditorAccessQueryOptions } from "#/modules/billing/model/subscription-queries";
import { invalidateEditSessionQueries } from "#/modules/viral-formats/model/edit-session-queries";
import type { NewBatchFormat } from "#/modules/viral-formats/model/edit-session";
import { isNewBatchFormat } from "#/modules/viral-formats/model/edit-session";
import type { ViralFormat } from "#/modules/viral-formats/model/viral-formats";
import { openMyEditWorkspace } from "#/modules/viral-formats/server/edit-session-functions";
import { Button } from "#/shared/ui/button";
import { ClaudeLogo } from "#/shared/ui/claude-logo";
import { FormAlert } from "#/shared/ui/form-alert";
import { toErrorMessage } from "#/shared/ui/to-error-message";

const FALLBACK_ERROR_MESSAGE = "Não foi possível abrir a edição. Tente de novo.";

interface ChooseFormatButtonProps {
    format: ViralFormat;
    isClaudeConnected: boolean;
    label?: string;
    /** Shown beside it, such as the dialog's Voltar. */
    children?: ReactNode;
}

function ConnectFirst({ children }: { children?: ReactNode }): ReactNode {
    return (
        <div className="grid gap-3">
            <p className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <ClaudeLogo className="mt-0.5 size-4 shrink-0" />
                <span>Para editar neste formato, conecte o Claude.</span>
            </p>
            <div className="flex flex-wrap gap-2">
                <Button asChild size="lg" className="font-bold">
                    <Link to="/claude">
                        Conectar o Claude
                        <ArrowRightIcon aria-hidden="true" className="size-4" />
                    </Link>
                </Button>
                {children}
            </div>
        </div>
    );
}

function SubscribeFirst({ children }: { children?: ReactNode }): ReactNode {
    return (
        <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
                Para editar neste formato, assine o Editor Oculto. Pague com o e-mail desta conta.
            </p>
            <div className="flex flex-wrap gap-2">
                <Button asChild size="lg" className="font-bold">
                    <a href={SUBSCRIPTION_CHECKOUT_URL}>
                        Assinar
                        <ArrowRightIcon aria-hidden="true" className="size-4" />
                    </a>
                </Button>
                {children}
            </div>
        </div>
    );
}

/** Choosing a format opens its workspace. */
function OpenSessionButton(props: {
    format: NewBatchFormat;
    label: string;
    children?: ReactNode;
}): ReactNode {
    const { format, label, children } = props;
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const open = useMutation({
        mutationFn: async () => await openMyEditWorkspace({ data: { format } }),
        onSuccess: async ({ sessionId }) => {
            await invalidateEditSessionQueries(queryClient);
            await navigate({ to: "/edits/$sessionId", params: { sessionId } });
        },
    });

    return (
        <div className="grid gap-3">
            <div className="flex flex-wrap gap-2">
                <Button
                    type="button"
                    size="lg"
                    className="font-bold"
                    disabled={open.isPending}
                    aria-busy={open.isPending}
                    onClick={() => open.mutate()}
                >
                    {label}
                    <ArrowRightIcon aria-hidden="true" className="size-4" />
                </Button>
                {children}
            </div>
            {open.isError === true && (
                <FormAlert message={toErrorMessage(open.error, FALLBACK_ERROR_MESSAGE)} />
            )}
        </div>
    );
}

function UnavailableFormat({
    label,
    children,
}: {
    label?: string;
    children?: ReactNode;
}): ReactNode {
    return (
        <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">
                A edição neste formato ainda não está disponível.
            </p>
            <div className="flex flex-wrap gap-2">
                {label !== undefined && (
                    <Button type="button" size="lg" disabled>
                        {label}
                    </Button>
                )}
                {children}
            </div>
        </div>
    );
}

export function ChooseFormatButton(props: ChooseFormatButtonProps): ReactNode {
    const { format, isClaudeConnected, label, children } = props;
    const formatId = format.id;
    // Until the answer arrives the usual button shows; the server still refuses without access.
    const { data: hasEditorAccess } = useQuery(myEditorAccessQueryOptions());

    if (isNewBatchFormat(formatId) === false) {
        return <UnavailableFormat label={label}>{children}</UnavailableFormat>;
    }

    if (hasEditorAccess === false) {
        return <SubscribeFirst>{children}</SubscribeFirst>;
    }

    if (isClaudeConnected === false) {
        return <ConnectFirst>{children}</ConnectFirst>;
    }

    return (
        <OpenSessionButton format={formatId} label={label ?? "Escolher formato"}>
            {children}
        </OpenSessionButton>
    );
}
