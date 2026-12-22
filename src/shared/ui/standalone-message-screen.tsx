import ArrowLeftIcon from "~icons/lucide/arrow-left";
import { Link } from "@tanstack/react-router";
import { use } from "react";
import type { ReactNode, Ref } from "react";
import { AppPanelContext } from "#/shared/ui/app-panel-context";
import { BrandMark } from "#/shared/ui/brand-logo";
import { Button } from "#/shared/ui/button";

interface StandaloneMessageScreenProps {
    title: string;
    description: string;
    /** Extra actions shown before the way back. */
    actions?: ReactNode;
    /** The way back; the start page unless a closer place fits (a missing video goes to Vídeos). */
    returnLink?: ReactNode;
    /** Set when the screen replaces another one and focus must move to its heading. */
    headingRef?: Ref<HTMLHeadingElement>;
}

interface MessageBodyProps extends StandaloneMessageScreenProps {
    hasBrand: boolean;
}

function HomeLink(): ReactNode {
    return (
        <Button asChild variant="secondary">
            <Link to="/">
                <ArrowLeftIcon aria-hidden="true" />
                Ir para o início
            </Link>
        </Button>
    );
}

function MessageBody({
    title,
    description,
    actions,
    returnLink,
    headingRef,
    hasBrand,
}: MessageBodyProps): ReactNode {
    return (
        <div className="grid min-w-0 max-w-md grid-cols-1 wrap-anywhere justify-items-center gap-4 text-center">
            {hasBrand === true && <BrandMark className="h-14" />}
            {/* Focused only from code, to announce the page; it is not a stop for Tab. */}
            <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-title font-semibold tracking-title outline-none"
            >
                {title}
            </h1>
            <p className="text-muted-foreground">{description}</p>
            <div className="mt-2 flex max-w-full flex-wrap justify-center gap-2">
                {actions}
                {returnLink ?? <HomeLink />}
            </div>
        </div>
    );
}

/**
 * A full page for when there is no screen to show: an unknown address or an unexpected error.
 * Inside the app's panel it keeps the layout, whose main landmark and brand it does not repeat.
 */
export function StandaloneMessageScreen(props: StandaloneMessageScreenProps): ReactNode {
    const isInsideAppPanel = use(AppPanelContext);

    if (isInsideAppPanel === true) {
        return (
            <div className="grid grid-cols-1 place-items-center py-12">
                <MessageBody {...props} hasBrand={false} />
            </div>
        );
    }

    return (
        <main className="grid min-h-dvh grid-cols-1 place-items-center px-4 py-12">
            <MessageBody {...props} hasBrand={true} />
        </main>
    );
}
