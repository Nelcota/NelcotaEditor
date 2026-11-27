import { auth } from "#/modules/auth/server/auth.server";
import { AuthBodyTooLargeError, prepareAuthRequest } from "#/modules/auth/server/client-ip.server";
import { findClaudeConnectedAt } from "#/modules/auth/server/claude-connection.server";
import { getSessionUser } from "#/modules/auth/server/get-session-user.server";
import { logAuthSecurityEvent } from "#/modules/auth/server/log-auth-security-event.server";
import { recordEditorMilestone } from "#/modules/auth/server/record-editor-milestone.server";
import { HTTP_PAYLOAD_TOO_LARGE, errorResponse } from "#/shared/server/http-response";
import { logger } from "#/shared/server/logger.server";

const CLAUDE_CONSENT_ENDPOINT = "/api/auth/oauth2/consent";

async function recordApprovedClaudeConnection(request: Request): Promise<void> {
    try {
        const person = await getSessionUser(request.headers);

        if (person === null) {
            return;
        }

        const connectedAt = await findClaudeConnectedAt(person.id);

        if (connectedAt !== null) {
            await recordEditorMilestone({
                userId: person.id,
                milestone: "claude_connected",
                occurredAt: connectedAt,
            });
        }
    } catch (error) {
        logger.warn({ error }, "Could not measure Claude connection after consent");
    }
}

/** /api/auth/*: Better Auth, with the client IP its rate limit keys on and a capped body. */
export async function handleAuthRequest(request: Request): Promise<Response> {
    try {
        const authRequest = await prepareAuthRequest(request);
        const response = await auth.handler(authRequest);
        logAuthSecurityEvent(authRequest, response);

        if (
            authRequest.method === "POST" &&
            new URL(authRequest.url).pathname === CLAUDE_CONSENT_ENDPOINT &&
            response.status < 400
        ) {
            await recordApprovedClaudeConnection(authRequest);
        }

        return response;
    } catch (error) {
        if (error instanceof AuthBodyTooLargeError) {
            return errorResponse(HTTP_PAYLOAD_TOO_LARGE, "Envio grande demais.");
        }

        throw error;
    }
}
