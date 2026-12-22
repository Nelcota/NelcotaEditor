import { toAuthErrorMessage } from "#/modules/auth/model/auth-error-message";
import { reportClientProblem } from "#/shared/errors/report-client-problem";

interface AuthResult {
    error: { code?: string | undefined; status?: number | undefined } | null;
}

export type AuthRequest = () => Promise<AuthResult>;

/**
 * Runs a Better Auth client call and returns the message to show, or null when it worked.
 * Better Auth reports rejected requests in `error`, but a network failure throws instead.
 */
export async function runAuthRequest(request: AuthRequest): Promise<string | null> {
    try {
        const result = await request();
        const error = result.error;

        if (error === null) {
            return null;
        }

        return toAuthErrorMessage(error.code, error.status);
    } catch (error) {
        reportClientProblem("Auth request failed", error);
        return toAuthErrorMessage(undefined);
    }
}
