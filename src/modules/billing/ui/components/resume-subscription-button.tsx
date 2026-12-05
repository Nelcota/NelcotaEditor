import { useMutation } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { startMySubscription } from "#/modules/billing/server/subscription-functions";
import { Button } from "#/shared/ui/button";
import { FormAlert } from "#/shared/ui/form-alert";
import { toErrorMessage } from "#/shared/ui/to-error-message";

const FALLBACK_ERROR_MESSAGE =
    "Não foi possível abrir o pagamento. Confira sua conexão e tente de novo.";

/** For someone who cancelled: the way back to Asaas's page, charged only when the paid days end. */
export function ResumeSubscriptionButton({ label }: { label: string }): ReactNode {
    const checkout = useMutation({
        mutationFn: async () => await startMySubscription(),
        onSuccess: ({ checkoutUrl }) => window.location.assign(checkoutUrl),
    });

    return (
        <div className="grid justify-items-start gap-3">
            <Button
                type="button"
                variant="secondary"
                className="min-h-11"
                isLoading={checkout.isPending}
                loadingLabel="Abrindo pagamento…"
                onClick={() => checkout.mutate()}
            >
                {label}
            </Button>
            {checkout.isError === true && (
                <FormAlert message={toErrorMessage(checkout.error, FALLBACK_ERROR_MESSAGE)} />
            )}
        </div>
    );
}
