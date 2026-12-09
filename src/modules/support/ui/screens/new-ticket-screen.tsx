import ChevronLeftIcon from "~icons/lucide/chevron-left";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { TicketTopic } from "#/modules/support/model/support-ticket";
import { BACK_LINK_CLASS } from "#/modules/support/ui/components/back-link-class";
import { NewTicketForm } from "#/modules/support/ui/components/new-ticket-form";
import { TopicChoice } from "#/modules/support/ui/components/topic-choice";
import { cn } from "#/shared/ui/cn";

interface NewTicketScreenProps {
    /** Null until the person picks the area; the page asks for it first. */
    topic: TicketTopic | null;
    videoId: string | null;
}

/** Nova conversa in the inbox's right pane: the area first, then what is happening. */
export function NewTicketScreen({ topic, videoId }: NewTicketScreenProps): ReactNode {
    return (
        <div className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-8">
            <header className="grid gap-3">
                <Link to="/support" className={cn(BACK_LINK_CLASS, "@3xl/support:hidden")}>
                    <ChevronLeftIcon aria-hidden="true" className="size-4 rtl:-scale-x-100" />
                    Suas conversas
                </Link>
                <h2 className="text-lg font-semibold">Nova conversa</h2>
                <p className="text-pretty text-muted-foreground">
                    A equipe responde aqui e avisa por e-mail.
                </p>
            </header>
            {topic === null && <TopicChoice videoId={videoId ?? undefined} />}
            {topic !== null && <NewTicketForm key={topic} draft={{ topic, videoId }} />}
        </div>
    );
}
