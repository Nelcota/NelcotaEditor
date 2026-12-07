import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { db } from "#/db/database.server";
import { appSwitches } from "#/modules/app-switches/app-switches.schema";
import { saveAppSwitch } from "#/modules/app-switches/server/app-switches.server";
import { session, user } from "#/modules/auth/auth.schema";
import { auth } from "#/modules/auth/server/auth.server";
import { handleAvatarUpload, serveAvatar } from "#/modules/auth/server/avatar-routes.server";

// Runs against the test database from .env.test: bun run test:integration

const HTTP_UNAUTHORIZED = 401;
const AVATAR_URL = "http://localhost/api/account/avatar";
const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

interface SignedInAccount {
    userId: string;
    headers: Headers;
}

/** "a=1; Path=/" from each Set-Cookie becomes "a=1" in one Cookie header. */
function toCookieHeaders(setCookieHeaders: Headers): Headers {
    const cookie = setCookieHeaders
        .getSetCookie()
        .map((setCookie) => setCookie.split(";")[0] ?? "")
        .join("; ");

    return new Headers({ cookie });
}

async function signIn(): Promise<SignedInAccount> {
    const id = randomUUID();
    const email = `avatar-route-${id}@example.com`;
    const password = `senha-${id}`;
    const signedUp = await auth.api.signUpEmail({ body: { name: "Conta Teste", email, password } });
    await db.update(user).set({ emailVerified: true }).where(eq(user.email, email));
    const signedIn = await auth.api.signInEmail({ body: { email, password }, returnHeaders: true });

    return { userId: signedUp.user.id, headers: toCookieHeaders(signedIn.headers) };
}

function uploadAvatar(headers: Headers): Promise<Response> {
    return handleAvatarUpload(
        new Request(AVATAR_URL, { method: "POST", headers, body: PNG_SIGNATURE }),
    );
}

afterEach(async () => {
    await db.delete(appSwitches).where(eq(appSwitches.key, "maintenance-mode"));
});

afterAll(async () => {
    await db.$client.end();
});

describe("POST /api/account/avatar", () => {
    it("rejects an upload without a session", async () => {
        const response = await uploadAvatar(new Headers());

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
    });

    it("rejects an upload from a session ended on another device", async () => {
        const account = await signIn();
        await db.delete(session).where(eq(session.userId, account.userId));

        const response = await uploadAvatar(account.headers);

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
    });

    it("refuses an upload during maintenance", async () => {
        const account = await signIn();
        await saveAppSwitch({ key: "maintenance-mode", isEnabled: true, adminId: account.userId });

        await expect(uploadAvatar(account.headers)).rejects.toThrow(
            "O Editor Oculto está em manutenção",
        );
    });
});

describe("GET /api/account/avatar", () => {
    it("rejects a request without a session", async () => {
        const response = await serveAvatar(new Request(AVATAR_URL));

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
    });
});
