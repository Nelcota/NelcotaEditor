import ChevronLeftIcon from "~icons/lucide/chevron-left";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { TicketTopic } from "#/modules/support/model/support-ticket";
import { NewTicketForm } from "#/modules/support/ui/components/new-ticket-form";
import { TopicChoice } from "#/modules/support/ui/components/topic-choice";

interface NewTicketScreenProps {
    /** Null until the person picks the area; the page asks for it first. */
    topic: TicketTopic | null;
    videoId: string | null;
}

/** Nova conversa in the inbox's right pane: the area first, then what is happening. */
export function NewTicketScreen({ topic, videoId }: NewTicketScreenProps): ReactNode {
    return (
        <div className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6">
            <header className="grid gap-3">
                <Link
                    to="/support"
                    className="inline-flex items-center gap-1 justify-self-start rounded-md text-meta text-muted-foreground outline-none hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring @3xl/support:hidden [&>svg]:size-4"
                >
                    <ChevronLeftIcon aria-hidden="true" />
                    Suas conversas
                </Link>
                <h2 className="text-2xl font-extrabold tracking-[-0.02em]">Nova conversa</h2>
                <p className="text-pretty text-muted-foreground">
                    A equipe responde aqui e avisa por e-mail.
                </p>
            </header>
            {topic === null && <TopicChoice videoId={videoId ?? undefined} />}
            {topic !== null && <NewTicketForm key={topic} draft={{ topic, videoId }} />}
        </div>
    );
}
