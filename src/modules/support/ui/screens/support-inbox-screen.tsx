import PlusIcon from "~icons/lucide/plus";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ConversationList } from "#/modules/support/ui/components/conversation-list";
import { Button } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
import { ScreenTitle } from "#/shared/ui/screen-title";

// An open pane has its own primary submit, so the header button steps back to outline.
const NEW_CONVERSATION_VARIANTS = {
    open: "outline",
    closed: "default",
} as const;

interface SupportInboxScreenProps {
    /** The right pane: an open conversation, a new one, or the hint to pick one. */
    pane: ReactNode;
    /** A conversation or the new one is open; on a narrow panel it replaces the list. */
    isPaneOpen: boolean;
}

function toPaneState(isPaneOpen: boolean): keyof typeof NEW_CONVERSATION_VARIANTS {
    if (isPaneOpen === true) {
        return "open";
    }

    return "closed";
}

/**
 * Suporte as an inbox: the conversations on the left, the open one on the right. A narrow panel
 * shows one side at a time, chosen by the URL.
 */
export function SupportInboxScreen({ pane, isPaneOpen }: SupportInboxScreenProps): ReactNode {
    return (
        <div className="@container/support grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="grid gap-2">
                    <ScreenTitle eyebrow="Geral" title="Suporte" />
                </div>
                <Button
                    asChild
                    size="lg"
                    variant={NEW_CONVERSATION_VARIANTS[toPaneState(isPaneOpen)]}
                >
                    <Link to="/support/new">
                        <PlusIcon aria-hidden="true" />
                        Nova conversa
                    </Link>
                </Button>
            </header>
            <div className="grid min-w-0 grid-cols-1 gap-6 @3xl/support:grid-cols-[20rem_minmax(0,1fr)] @3xl/support:rounded-2xl @3xl/support:border @3xl/support:border-card-border @3xl/support:p-6">
                <div
                    className={cn(
                        "@3xl/support:border-e @3xl/support:border-border @3xl/support:pe-3",
                        isPaneOpen === true && "@max-3xl/support:hidden",
                    )}
                >
                    <ConversationList />
                </div>
                <div
                    className={cn(
                        "min-w-0 @3xl/support:px-3",
                        isPaneOpen === false && "@max-3xl/support:hidden",
                    )}
                >
                    {pane}
                </div>
            </div>
        </div>
    );
}
