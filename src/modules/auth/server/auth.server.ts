import { betterAuth } from "better-auth";
import type { User } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, jwt } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { z } from "zod";
import { db } from "#/db/database.server";
import { isAppSwitchEnabled } from "#/modules/app-switches/server/app-switches.server";
import {
    BANNED_USER_MESSAGE,
    SIGN_UP_CLOSED_CODE,
    SIGN_UP_CLOSED_MESSAGE,
    VIDEOS_STILL_PROCESSING_CODE,
} from "#/modules/auth/model/auth-error-message";
import {
    LAST_ADMIN_CODE,
    LAST_ADMIN_DELETE_MESSAGE,
    LastAdminError,
} from "#/modules/auth/model/last-admin-error";
import { MAX_NAME_LENGTH, MIN_PASSWORD_LENGTH } from "#/modules/auth/model/auth-forms";
import {
    ADMIN_ROLE,
    USER_ROLE,
    account,
    jwks,
    oauthAccessToken,
    oauthClient,
    oauthClientAssertion,
    oauthClientResource,
    oauthConsent,
    oauthRefreshToken,
    oauthResource,
    rateLimit,
    session,
    user,
    verification,
} from "#/modules/auth/auth.schema";
import {
    recordImpersonationStart,
    recordImpersonationStop,
} from "#/modules/admin/server/record-admin-action.server";
import { buildCaptchaPlugins } from "#/modules/auth/server/auth-captcha.server";
import { disconnectClaude } from "#/modules/auth/server/claude-connection.server";
import {
    CLAUDE_CONNECT_PATH,
    CLAUDE_CONSENT_PATH,
    MCP_SCOPES,
    toMcpResource,
} from "#/modules/auth/model/mcp-connection";
import {
    queueExistingAccountEmail,
    queueResetPasswordEmail,
    queueVerificationEmail,
} from "#/modules/auth/server/auth-email-callbacks.server";
import { AUTH_RATE_LIMIT } from "#/modules/auth/server/auth-rate-limit.server";
import { getClientIpHeaders } from "#/modules/auth/server/client-ip.server";
import { rejectOAuthGrantWhileImpersonating } from "#/modules/auth/server/impersonation-oauth-guard.server";
import { keepImpersonatedSessionExpiry } from "#/modules/auth/server/impersonation-session.server";
import {
    isHoneypotFilledInRequest,
    rejectHoneypotSignUp,
} from "#/modules/auth/server/sign-up-honeypot.server";
import { deleteAccountWithSubscription } from "#/modules/billing/server/delete-account-with-subscription.server";
import { AccountHasWorkingVideosError } from "#/modules/video-records/server/delete-user-videos.server";
import { getEnvironment, InvalidEnvironmentError } from "#/shared/server/env.server";

const MIN_SECRET_LENGTH = 32;
const SESSION_COOKIE_CACHE_SECONDS = 5 * 60;

const environment = getEnvironment();

function readAuthSecret(): string {
    const secret = environment.BETTER_AUTH_SECRET;

    if (secret === undefined || secret.length < MIN_SECRET_LENGTH) {
        throw new InvalidEnvironmentError(["BETTER_AUTH_SECRET"]);
    }

    return secret;
}

function readAuthUrl(): string {
    const authUrl = environment.BETTER_AUTH_URL;

    if (authUrl === undefined) {
        throw new InvalidEnvironmentError(["BETTER_AUTH_URL"]);
    }

    return authUrl;
}

/**
 * A person's Claude signs in to Editor Oculto through OAuth and gets a token bound to /api/mcp.
 * Claude registers itself on first connect (claude.ai's "Register automatically"), so registration
 * is open; each registered client gets only the scopes below, and the person still approves it on
 * the consent page. Session JWTs are off: they would share the access tokens' signing key.
 */
const jwtPlugin = jwt({ disableSettingJwtHeader: true });

/** The audience every MCP access token carries; /api/mcp checks it on each request. */
export const MCP_RESOURCE = toMcpResource(readAuthUrl());

const mcpPlugin = mcp({
    loginPage: CLAUDE_CONNECT_PATH,
    consentPage: CLAUDE_CONSENT_PATH,
    resource: MCP_RESOURCE,
    scopes: [...MCP_SCOPES],
    allowDynamicClientRegistration: true,
    allowUnauthenticatedClientRegistration: true,
    clientRegistrationDefaultScopes: [...MCP_SCOPES],
    clientRegistrationDefaultApplicationType: "infer",
});

/**
 * Deletes the account in the same transaction as its videos, so a video started meanwhile cannot
 * leave files behind. Better Auth's own delete, which runs next, then finds nothing left to remove.
 */
async function deleteAccountBeforeBetterAuth(deletedUser: User): Promise<void> {
    try {
        await deleteAccountWithSubscription(deletedUser.id);
    } catch (error) {
        // Nobody could open the admin panel again. Admins cannot delete each other from the panel,
        // so this is the only way the last one could go.
        if (error instanceof LastAdminError) {
            throw new APIError("BAD_REQUEST", {
                message: LAST_ADMIN_DELETE_MESSAGE,
                code: LAST_ADMIN_CODE,
            });
        }

        if (error instanceof AccountHasWorkingVideosError) {
            throw new APIError("BAD_REQUEST", {
                message: "Cancele os vídeos em processamento antes de excluir a conta.",
                code: VIDEOS_STILL_PROCESSING_CODE,
            });
        }

        throw error;
    }
}

/**
 * Better Auth's sign-up and update-user endpoints accept a name of any length; the form's limit is
 * only for the user's convenience, so the server enforces it too and stores the name trimmed, as
 * it was measured. Updates without a name pass unchanged.
 */
async function trimNameWithinLimit(fields: {
    name?: unknown;
}): Promise<{ data: { name: string } } | undefined> {
    const name = fields.name;

    if (name === undefined) {
        return undefined;
    }

    if (typeof name !== "string" || name.trim().length === 0) {
        throw new APIError("BAD_REQUEST", { message: "Digite seu nome." });
    }

    const trimmedName = name.trim();

    if (Array.from(trimmedName).length > MAX_NAME_LENGTH) {
        throw new APIError("BAD_REQUEST", { message: "Nome muito longo." });
    }

    return { data: { name: trimmedName } };
}

/** The name is checked first, so a caught bot with a bad name gets the same error as a person. */
async function checkNewUser(
    newUser: { name?: unknown },
    context: { path?: string; body?: unknown } | null,
): Promise<{ data: { name: string } } | undefined> {
    const result = await trimNameWithinLimit(newUser);
    rejectHoneypotSignUp(context);
    return result;
}

async function notifyOwnerOfSignUpAttempt(
    attempt: { user: User },
    request: Request | undefined,
): Promise<void> {
    if ((await isHoneypotFilledInRequest(request)) === true) {
        return;
    }

    await queueExistingAccountEmail(attempt);
}

const DELETE_USER_PATH = "/delete-user";

const deleteUserBodySchema = z.object({ password: z.string().min(1) });

/**
 * Better Auth skips the password on /delete-user when the session is under a day old, so anyone
 * at an unlocked computer could erase the account. The password is required every time.
 */
function requirePasswordToDeleteUser(body: unknown): void {
    const result = deleteUserBodySchema.safeParse(body);

    if (result.success === false) {
        throw new APIError("BAD_REQUEST", { message: "Digite sua senha para excluir a conta." });
    }
}

const SIGN_UP_PATH = "/sign-up/email";
const SIGN_IN_PATH = "/sign-in/email";
const signUpBodySchema = z.object({ name: z.string() });

const signUpResponseSchema = z.object({
    token: z.null(),
    user: z.object({
        id: z.string(),
        name: z.string(),
        email: z.string(),
        image: z.string().nullish(),
        createdAt: z.date(),
    }),
});

type SignedUpUser = z.infer<typeof signUpResponseSchema>["user"];

interface NormalizedSignUpResponse {
    token: null;
    user: SignedUpUser & {
        updatedAt: Date;
        image: string | null;
        emailVerified: false;
        role: typeof USER_ROLE;
        banned: false;
        banReason: null;
        banExpires: null;
    };
}

/** A public sign-up exposes the same fields for a new, existing or rejected account. */
function normalizeSignUpResponse(returned: unknown): NormalizedSignUpResponse | null {
    const result = signUpResponseSchema.safeParse(returned);

    if (result.success === false) {
        return null;
    }

    const { user: signedUpUser } = result.data;
    return {
        token: null,
        user: {
            ...signedUpUser,
            updatedAt: signedUpUser.createdAt,
            name: signedUpUser.name.trim(),
            image: signedUpUser.image ?? null,
            emailVerified: false,
            role: USER_ROLE,
            banned: false,
            banReason: null,
            banExpires: null,
        },
    };
}

const CHANGE_PASSWORD_PATH = "/change-password";
const changedPasswordResponseSchema = z.object({ user: z.object({ id: z.string().min(1) }) });

/**
 * Revoking sessions leaves Claude's OAuth tokens alive (their session link is set to null), so a
 * password changed because someone else got in would still let that person's Claude in.
 * A failed change returns an error, which carries no user, and disconnects nothing.
 */
async function disconnectClaudeAfterPasswordChange(returned: unknown): Promise<void> {
    const result = changedPasswordResponseSchema.safeParse(returned);

    if (result.success === false) {
        return;
    }

    await disconnectClaude(result.data.user.id);
}

/** A reset means the password may have leaked, so any Claude connected with it goes too. */
async function disconnectClaudeAfterPasswordReset(reset: { user: User }): Promise<void> {
    await disconnectClaude(reset.user.id);
}

const REVOKE_USER_SESSIONS_PATH = "/admin/revoke-user-sessions";
const revokedSessionsResponseSchema = z.object({ success: z.literal(true) });
const revokeUserSessionsBodySchema = z.object({ userId: z.string().min(1) });

/**
 * An admin ends a person's sessions when the account looks taken over; Claude's tokens are not
 * sessions, so they are cut off here too. A refused revoke returns an error and cuts nothing.
 */
async function disconnectClaudeAfterSessionsRevoked(revoke: {
    body: unknown;
    returned: unknown;
}): Promise<void> {
    const response = revokedSessionsResponseSchema.safeParse(revoke.returned);
    const body = revokeUserSessionsBodySchema.safeParse(revoke.body);

    if (response.success === false || body.success === false) {
        return;
    }

    await disconnectClaude(body.data.userId);
}

const runAfterAuthHooks = createAuthMiddleware(async (context) => {
    if (context.path === CHANGE_PASSWORD_PATH) {
        await disconnectClaudeAfterPasswordChange(context.context.returned);
        return undefined;
    }

    if (context.path === REVOKE_USER_SESSIONS_PATH) {
        await disconnectClaudeAfterSessionsRevoked({
            body: context.body,
            returned: context.context.returned,
        });
        return undefined;
    }

    if (context.path !== SIGN_UP_PATH) {
        return undefined;
    }

    const signUpResponse = normalizeSignUpResponse(context.context.returned);

    if (signUpResponse === null) {
        return undefined;
    }

    return context.json(signUpResponse);
});

/**
 * Runs before the captcha and the email lookup, so a closed sign-up answers the same for every
 * address and never emails the owner of a taken one.
 */
async function rejectSignUpWhileClosed(): Promise<void> {
    if ((await isAppSwitchEnabled("sign-up")) === true) {
        return;
    }

    throw new APIError("FORBIDDEN", { message: SIGN_UP_CLOSED_MESSAGE, code: SIGN_UP_CLOSED_CODE });
}

const runBeforeAuthHooks = createAuthMiddleware(async (ctx) => {
    await rejectOAuthGrantWhileImpersonating(ctx);

    if (ctx.path === DELETE_USER_PATH) {
        requirePasswordToDeleteUser(ctx.body);
    }

    if (ctx.path === SIGN_UP_PATH) {
        await rejectSignUpWhileClosed();
        const signUp = signUpBodySchema.safeParse(ctx.body);

        if (signUp.success === true) {
            await trimNameWithinLimit(signUp.data);
        }
    }

    if (ctx.path !== SIGN_UP_PATH && ctx.path !== SIGN_IN_PATH) {
        return undefined;
    }

    if ((await isAppSwitchEnabled("email-verification")) === true) {
        return undefined;
    }

    // Better Auth merges these options into this request's context. Billing can still require
    // actual ownership of the address because no account is marked verified here.
    return {
        context: {
            context: {
                options: {
                    emailAndPassword: { requireEmailVerification: false },
                    emailVerification: { sendOnSignUp: false },
                },
            },
        },
    };
});

const adminPlugin = admin({
    defaultRole: USER_ROLE,
    adminRoles: [ADMIN_ROLE],
    bannedUserMessage: BANNED_USER_MESSAGE,
});

/** The only admin routes the browser calls; the admin screens reach the rest through server code. */
const ADMIN_PATHS_FOR_THE_BROWSER = ["/admin/impersonate-user", "/admin/stop-impersonating"];

/**
 * Better Auth serves every endpoint over HTTP, but server code calls them directly and never
 * through these paths. Open, they let an admin skip the panel's checks (set another admin's
 * password, create a hidden admin, delete an account and leave its files) and let anyone holding
 * a session guess its password 100 times a minute. Built from the plugin, so admin routes added by
 * an upgrade start closed.
 */
const PATHS_CLOSED_TO_THE_BROWSER = [
    ...Object.values(adminPlugin.endpoints)
        .map((endpoint) => endpoint.path)
        .filter((path) => ADMIN_PATHS_FOR_THE_BROWSER.includes(path) === false),
    "/verify-password",
    // The JWT plugin's session token route; MCP clients get tokens from /oauth2/token instead.
    "/token",
];

export const auth = betterAuth({
    baseURL: environment.BETTER_AUTH_URL,
    disabledPaths: PATHS_CLOSED_TO_THE_BROWSER,
    secret: readAuthSecret(),
    database: drizzleAdapter(db, {
        provider: "pg",
        schema: {
            user,
            session,
            account,
            verification,
            rateLimit,
            jwks,
            oauthClient,
            oauthResource,
            oauthClientResource,
            oauthRefreshToken,
            oauthAccessToken,
            oauthConsent,
            oauthClientAssertion,
        },
    }),
    emailAndPassword: {
        enabled: true,
        minPasswordLength: MIN_PASSWORD_LENGTH,
        requireEmailVerification: true,
        // Keep the generic duplicate response even when the verification switch is off.
        autoSignIn: false,
        sendResetPassword: queueResetPasswordEmail,
        revokeSessionsOnPasswordReset: true,
        onPasswordReset: disconnectClaudeAfterPasswordReset,
        onExistingUserSignUp: notifyOwnerOfSignUpAttempt,
    },
    emailVerification: {
        sendVerificationEmail: queueVerificationEmail,
        sendOnSignUp: true,
        // A person who lost the first link gets a new one by trying to sign in.
        sendOnSignIn: true,
        autoSignInAfterVerification: true,
    },
    session: {
        // Every video range request reads the session; a signed cookie answers that for 5 minutes
        // instead of the database. Trade-off (decided 2026-11-21): a session ended elsewhere keeps
        // streaming media for up to 5 minutes. Server functions skip the cache (authMiddleware).
        cookieCache: { enabled: true, maxAge: SESSION_COOKIE_CACHE_SECONDS },
    },
    user: {
        // The before hook requires a password, and Better Auth checks it before calling beforeDelete.
        deleteUser: {
            enabled: true,
            beforeDelete: deleteAccountBeforeBetterAuth,
        },
    },
    hooks: {
        before: runBeforeAuthHooks,
        after: runAfterAuthHooks,
    },
    rateLimit: AUTH_RATE_LIMIT,
    advanced: {
        ipAddress: { ipAddressHeaders: getClientIpHeaders() },
    },
    databaseHooks: {
        user: {
            create: { before: checkNewUser },
            update: { before: trimNameWithinLimit },
        },
        session: {
            // "Entrar como cliente" is called by the browser straight to Better Auth, so its start
            // and end are recorded here, from the visit's session row.
            create: { after: recordImpersonationStart },
            update: { before: keepImpersonatedSessionExpiry },
            delete: { after: recordImpersonationStop },
        },
    },
    // tanstackStartCookies must stay last: it sets the cookies the other plugins produce.
    // The admin plugin comes first: after the captcha spread, TypeScript would lose the fields it
    // adds to the user and session types.
    plugins: [
        adminPlugin,
        ...buildCaptchaPlugins(environment),
        jwtPlugin,
        mcpPlugin,
        tanstackStartCookies(),
    ],
});
