/**
 * Server function errors reach the browser as a plain Error with only their message, so the
 * message is the one thing that tells known errors apart. Server code throws these exact texts.
 */
export const SESSION_EXPIRED_MESSAGE = "Sua sessão expirou. Entre novamente.";
export const ADMIN_ONLY_MESSAGE = "Esta área é só para administradores.";

export type RouteErrorKind = "session-expired" | "no-permission" | "unexpected";

const KIND_BY_MESSAGE: ReadonlyMap<string, RouteErrorKind> = new Map<string, RouteErrorKind>([
    [SESSION_EXPIRED_MESSAGE, "session-expired"],
    [ADMIN_ONLY_MESSAGE, "no-permission"],
]);

/** Which page a route error gets: its own for known domain errors, the generic one otherwise. */
export function classifyRouteError(error: unknown): RouteErrorKind {
    if (error instanceof Error === false) {
        return "unexpected";
    }

    return KIND_BY_MESSAGE.get(error.message) ?? "unexpected";
}
