import type { ReactNode } from "react";
import { BRAND_MASCOT_INDEX, Mascot } from "#/shared/ui/mascot";

/** The right pane before a conversation is picked; a narrow panel shows the list instead. */
export function ConversationPlaceholder(): ReactNode {
    return (
        <div className="grid min-h-64 place-content-center justify-items-center gap-3 text-center">
            <Mascot index={BRAND_MASCOT_INDEX} className="size-12" />
            <p className="max-w-xs text-sm text-muted-foreground">
                Escolha uma conversa ao lado ou comece uma nova.
            </p>
        </div>
    );
}
