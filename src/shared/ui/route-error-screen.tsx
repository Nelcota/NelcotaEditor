import LogInIcon from "~icons/lucide/log-in";
import RotateCwIcon from "~icons/lucide/rotate-cw";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import type { ReactNode, Ref } from "react";
import { classifyRouteError } from "#/shared/errors/classify-route-error";
import { reportClientProblem } from "#/shared/errors/report-client-problem";
import { Button } from "#/shared/ui/button";
import { StandaloneMessageScreen } from "#/shared/ui/standalone-message-screen";
import { useFocusOnMount } from "#/shared/ui/use-focus-on-mount";
import { useTrackPromise } from "#/shared/ui/use-track-promise";

interface HeadingProps {
    headingRef: Ref<HTMLHeadingElement>;
}

/** Signing in again brings the person back to the page they were on (a relative path). */
function SessionExpiredScreen({ headingRef }: HeadingProps): ReactNode {
    const currentPath = useLocation({ select: (location) => location.href });

    return (
        <StandaloneMessageScreen
            headingRef={headingRef}
            title="Sua sessão expirou"
            description="Entre de novo para continuar de onde parou."
            actions={
                <Button asChild>
                    <Link to="/sign-in" search={{ redirect: currentPath }}>
                        <LogInIcon aria-hidden="true" />
                        Entrar de novo
                    </Link>
                </Button>
            }
        />
    );
}

function NoPermissionScreen({ headingRef }: HeadingProps): ReactNode {
    return (
        <StandaloneMessageScreen
            headingRef={headingRef}
            title="Sem acesso a esta página"
            description="Sua conta não tem permissão para ver esta página."
        />
    );
}

function UnexpectedErrorScreen({ headingRef, reset }: HeadingProps & { reset: () => void }) {
    const track = useTrackPromise();
    const router = useRouter();

    const retry = async (): Promise<void> => {
        reset();

        // A click handler has no caller to hand the failure to; the screen stays up to retry again.
        try {
            await router.invalidate();
        } catch (invalidateError) {
            reportClientProblem("Could not reload the route", invalidateError);
        }
    };

    return (
        <StandaloneMessageScreen
            headingRef={headingRef}
            title="Algo deu errado"
            description="Não foi possível carregar esta página. Tente de novo; se continuar, volte ao início."
            actions={
                <Button onClick={() => track(retry())}>
                    <RotateCwIcon aria-hidden="true" />
                    Tentar de novo
                </Button>
            }
        />
    );
}

/**
 * Last resort for errors no screen handled. Known domain errors get their own message and action;
 * the details of any other go to the error handlers, never to the page.
 */
export function RouteErrorScreen({ error, reset }: ErrorComponentProps): ReactNode {
    const headingRef = useFocusOnMount<HTMLHeadingElement>();
    const errorKind = classifyRouteError(error);

    useEffect(() => {
        if (errorKind !== "unexpected") {
            return;
        }

        reportClientProblem("Unhandled route error", error);
    }, [error, errorKind]);

    if (errorKind === "session-expired") {
        return <SessionExpiredScreen headingRef={headingRef} />;
    }

    if (errorKind === "no-permission") {
        return <NoPermissionScreen headingRef={headingRef} />;
    }

    return <UnexpectedErrorScreen headingRef={headingRef} reset={reset} />;
}
