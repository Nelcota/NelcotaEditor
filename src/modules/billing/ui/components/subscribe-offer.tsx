import ArrowRightIcon from "~icons/lucide/arrow-right";
import type { ReactNode } from "react";
import {
    CENTS_PER_REAL,
    SUBSCRIPTION_CHECKOUT_URL,
    SUBSCRIPTION_PRICE_CENTS,
} from "#/modules/billing/model/subscription-plan";
import type { SubscriptionView } from "#/modules/billing/model/subscription-view";
import { Button } from "#/shared/ui/button";
import { Spinner } from "#/shared/ui/spinner";

const MONTHLY_PRICE = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
}).format(SUBSCRIPTION_PRICE_CENTS / CENTS_PER_REAL);

function isWaitingForPayment(subscription: SubscriptionView | null): boolean {
    if (subscription === null || subscription.status !== "pending") {
        return false;
    }

    return new Date(subscription.checkoutExpiresAt).getTime() > Date.now();
}

/** For someone without the subscription: what it gives and the way to Hubla's payment page. */
export function SubscribeOffer({
    subscription,
}: {
    subscription: SubscriptionView | null;
}): ReactNode {
    return (
        <div className="grid gap-3">
            <div className="grid items-center gap-4 @2xl:grid-cols-[minmax(0,1fr)_auto] @2xl:gap-6">
                <div className="grid min-w-0 gap-1">
                    <h2 id="subscription" className="text-lg leading-tight font-bold">
                        Um formato novo todo mês
                    </h2>
                    <p className="text-sm text-pretty text-muted-foreground">
                        Acesse todos os formatos exclusivos para assinantes.
                    </p>
                </div>
                <div className="grid items-center gap-3 border-t border-card-border pt-4 @lg:grid-cols-[minmax(0,1fr)_auto] @lg:gap-5 @2xl:border-t-0 @2xl:border-s @2xl:pt-0 @2xl:ps-6">
                    <div id="subscription-terms" className="grid gap-1">
                        <p className="flex flex-wrap items-baseline gap-x-1.5">
                            <span className="text-2xl leading-none font-bold tracking-tight tabular-nums">
                                {MONTHLY_PRICE}
                            </span>
                            <span className="text-meta text-muted-foreground">por mês</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Cancele quando quiser. Pague com o e-mail desta conta.
                        </p>
                    </div>
                    <Button asChild size="lg" className="font-bold">
                        <a href={SUBSCRIPTION_CHECKOUT_URL} aria-describedby="subscription-terms">
                            Assinar
                            <ArrowRightIcon aria-hidden="true" className="size-4" />
                        </a>
                    </Button>
                </div>
            </div>
            {isWaitingForPayment(subscription) === true && (
                <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    <Spinner className="size-4" />
                    Esperando o pagamento ser confirmado. Esta página atualiza sozinha.
                </p>
            )}
        </div>
    );
}
