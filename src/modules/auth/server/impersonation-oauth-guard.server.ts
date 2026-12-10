import { APIError, getSessionFromCtx } from "better-auth/api";
import { z } from "zod";
import { logger } from "#/shared/server/logger.server";

type AuthEndpointContext = Parameters<typeof getSessionFromCtx>[0];

/** The routes where a signed-in person lets a client in and the client gets its code. */
const OAUTH_GRANT_PATHS = new Set([
    "/oauth2/authorize",
    "/oauth2/consent",
    "/oauth2/continue",
    "/oauth2/update-consent",
]);

const impersonatedSessionSchema = z.object({ impersonatedBy: z.string().min(1) });

/**
 * An admin visiting a customer's account must not connect a Claude in the customer's name: its
 * tokens would outlive the 1 hour visit and act as the customer.
 */
export async function rejectOAuthGrantWhileImpersonating(
    context: AuthEndpointContext,
): Promise<void> {
    if (OAUTH_GRANT_PATHS.has(context.path) === false) {
        return;
    }

    const currentSession = await getSessionFromCtx(context, {
        disableCookieCache: true,
        disableRefresh: true,
    });

    if (currentSession === null) {
        return;
    }

    const session = currentSession.session;

    if (impersonatedSessionSchema.safeParse(session).success === false) {
        return;
    }

    logger.warn({ userId: session.userId }, "OAuth grant refused during impersonation");
    throw new APIError("FORBIDDEN", {
        message: "Saia do modo de visita para conectar o seu editor a esta conta.",
    });
}
