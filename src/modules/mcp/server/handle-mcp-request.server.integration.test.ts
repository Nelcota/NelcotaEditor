import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { db } from "#/db/database.server";
import { appSwitches } from "#/modules/app-switches/app-switches.schema";
import { saveAppSwitch } from "#/modules/app-switches/server/app-switches.server";
import { ADMIN_ROLE, user } from "#/modules/auth/auth.schema";
import { MCP_RESOURCE, auth } from "#/modules/auth/server/auth.server";
import { getClientIpHeaders } from "#/modules/auth/server/client-ip.server";
import { disconnectClaude } from "#/modules/auth/server/claude-connection.server";
import {
    HUBLA_INVOICE_REFUNDED,
    HUBLA_PAYMENT_SUCCEEDED,
} from "#/modules/billing/model/hubla-event";
import { applyHublaPurchase } from "#/modules/billing/server/hubla-purchases.server";
import { handleMcpRequest } from "#/modules/mcp/server/handle-mcp-request.server";
import { transcripts } from "#/modules/transcription/transcription.schema";
import { videos } from "#/modules/video-records/video-records.schema";
import * as environmentModule from "#/shared/server/env.server";
import {
    edits,
    editSessions,
    editSessionVideos,
} from "#/modules/viral-formats/viral-formats.schema";
import { MAX_QUEUED_SESSIONS_FOR_CLAUDE } from "#/modules/viral-formats/model/edit-session";

// Runs against the test database from .env.test: bun run test:integration

const CLAUDE_CALLBACK = "https://claude.ai/api/mcp/auth_callback";
const APP_ORIGIN = new URL(MCP_RESOURCE).origin;
const HTTP_FOUND = 302;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_SERVICE_UNAVAILABLE = 503;
const TRIAL_WINDOW_MILLISECONDS = 60_000;
const RESET_TOKEN_LIFETIME_MILLISECONDS = 60_000;
const SSE_DATA_PREFIX = "data: ";
// randomInt excludes its upper bound, so 255 is never drawn.
const LAST_HOST_OCTET = 255;
const [CLIENT_IP_HEADER = "x-forwarded-for"] = getClientIpHeaders();

/** Each call from its own address, so the auth rate limits stay on without the tests sharing one. */
function uniqueClientIp(): string {
    const [first = 1, second = 1] = randomBytes(2);

    // The last octet keeps clear of 0 and 255, which are not host addresses.
    return `10.${first}.${second}.${randomInt(1, LAST_HOST_OCTET)}`;
}

interface SignedInPerson {
    userId: string;
    email: string;
    password: string;
    cookies: Headers;
}

const registeredClientSchema = z.object({ client_id: z.string() });
const consentAnswerSchema = z.object({ url: z.string() });
const tokenSchema = z.object({ access_token: z.string() });
const toolResultSchema = z.object({
    result: z.object({
        content: z.array(z.object({ type: z.literal("text"), text: z.string() })),
        isError: z.boolean().optional(),
    }),
});

const EDIT_TOOL_CASES = [
    {
        format: "this-or-that",
        tool: "create_contrast_edit",
        fields: {
            topic: "Fones de ouvido",
            comparisons: [{ start: 1, end: 3, label: "Com fio", verdict: "good" }],
        },
    },
    {
        format: "generic",
        tool: "create_gamified_edit",
        fields: {
            keywords: ["Bom"],
            highlights: [{ start: 1, end: 3, label: "Primeira dica", kind: "tip" }],
        },
    },
    {
        format: "ranking",
        tool: "create_ranking_edit",
        fields: {
            topic: "Melhores ferramentas",
            items: [
                { position: 2, at: 1, label: "CapCut" },
                { position: 1, at: 3, label: "Editor Oculto" },
            ],
        },
    },
    {
        format: "yap",
        tool: "create_yap_edit",
        fields: {
            keywords: ["Bom"],
            highlights: [{ start: 1, end: 3, label: "Primeira dica", kind: "tip" }],
        },
    },
    {
        format: "dynamic-captions",
        tool: "create_dynamic_captions_edit",
        fields: { keywords: ["Bom"] },
    },
] as const;

/** Like a browser: a later Set-Cookie replaces an earlier one, and an empty value clears it. */
function toCookieHeaders(setCookieHeaders: Headers): Headers {
    const cookies = new Map<string, string>();

    for (const setCookie of setCookieHeaders.getSetCookie()) {
        const pair = setCookie.split(";")[0] ?? "";
        const separatorIndex = pair.indexOf("=");
        const name = pair.slice(0, separatorIndex);
        const value = pair.slice(separatorIndex + 1);
        cookies.delete(name);

        if (value.length > 0) {
            cookies.set(name, value);
        }
    }

    const cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join("; ");

    return new Headers({ cookie, origin: APP_ORIGIN, [CLIENT_IP_HEADER]: uniqueClientIp() });
}

async function signIn(): Promise<SignedInPerson> {
    const id = randomUUID();
    const email = `mcp-${id}@example.com`;
    const password = `senha-${id}`;
    const ipHeaders = new Headers({ [CLIENT_IP_HEADER]: uniqueClientIp() });
    const signedUp = await auth.api.signUpEmail({
        body: { name: "Ana Teste", email, password },
        headers: ipHeaders,
    });
    await db.update(user).set({ emailVerified: true }).where(eq(user.email, email));
    const signedIn = await auth.api.signInEmail({
        body: { email, password },
        headers: ipHeaders,
        returnHeaders: true,
    });

    return {
        userId: signedUp.user.id,
        email,
        password,
        cookies: toCookieHeaders(signedIn.headers),
    };
}

/** An admin's "Entrar como cliente" visit to the customer's account, signed in as the customer. */
async function signInAsAdmin(): Promise<SignedInPerson> {
    const admin = await signIn();
    await db.update(user).set({ role: ADMIN_ROLE }).where(eq(user.id, admin.userId));
    // Signs in again so the session cookie cache carries the admin role.
    const adminSignIn = await auth.api.signInEmail({
        body: { email: admin.email, password: admin.password },
        headers: new Headers({ [CLIENT_IP_HEADER]: uniqueClientIp() }),
        returnHeaders: true,
    });

    return { ...admin, cookies: toCookieHeaders(adminSignIn.headers) };
}

async function startAdminVisit(customerId: string): Promise<SignedInPerson> {
    const admin = await signInAsAdmin();
    const visit = await auth.api.impersonateUser({
        body: { userId: customerId },
        headers: admin.cookies,
        returnHeaders: true,
    });

    return { ...admin, userId: customerId, cookies: toCookieHeaders(visit.headers) };
}

async function registerClaude(): Promise<string> {
    const response = await auth.handler(
        new Request(`${APP_ORIGIN}/api/auth/oauth2/register`, {
            method: "POST",
            headers: { "content-type": "application/json", [CLIENT_IP_HEADER]: uniqueClientIp() },
            body: JSON.stringify({
                client_name: "Claude",
                redirect_uris: [CLAUDE_CALLBACK],
                token_endpoint_auth_method: "none",
                grant_types: ["authorization_code", "refresh_token"],
                response_types: ["code"],
            }),
        }),
    );

    return registeredClientSchema.parse(await response.json()).client_id;
}

/** The consent page's signed query, from where the authorize endpoint sends the browser. */
async function authorize(person: SignedInPerson, clientId: string, challenge: string) {
    const query = new URLSearchParams({
        response_type: "code",
        client_id: clientId,
        redirect_uri: CLAUDE_CALLBACK,
        scope: "openid profile offline_access",
        state: "state-1",
        code_challenge: challenge,
        code_challenge_method: "S256",
        resource: MCP_RESOURCE,
    });
    const response = await auth.handler(
        new Request(`${APP_ORIGIN}/api/auth/oauth2/authorize?${query}`, {
            headers: person.cookies,
        }),
    );
    const location = new URL(response.headers.get("location") ?? "", APP_ORIGIN);

    return {
        status: response.status,
        pathname: location.pathname,
        query: location.search.slice(1),
    };
}

async function approve(person: SignedInPerson, signedQuery: string): Promise<string> {
    const headers = new Headers(person.cookies);
    headers.set("content-type", "application/json");
    const response = await auth.handler(
        new Request(`${APP_ORIGIN}/api/auth/oauth2/consent`, {
            method: "POST",
            headers,
            body: JSON.stringify({ accept: true, oauth_query: signedQuery }),
        }),
    );
    const callback = new URL(consentAnswerSchema.parse(await response.json()).url);

    return callback.searchParams.get("code") ?? "";
}

async function exchangeCode(clientId: string, code: string, verifier: string): Promise<string> {
    const response = await auth.handler(
        new Request(`${APP_ORIGIN}/api/auth/oauth2/token`, {
            method: "POST",
            headers: {
                "content-type": "application/x-www-form-urlencoded",
                [CLIENT_IP_HEADER]: uniqueClientIp(),
            },
            body: new URLSearchParams({
                grant_type: "authorization_code",
                code,
                redirect_uri: CLAUDE_CALLBACK,
                client_id: clientId,
                code_verifier: verifier,
                resource: MCP_RESOURCE,
            }),
        }),
    );

    return tokenSchema.parse(await response.json()).access_token;
}

/** Claude's whole first connection: register, authorize, consent and the code exchange. */
async function connectClaude(person: SignedInPerson): Promise<string> {
    const clientId = await registerClaude();
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const consent = await authorize(person, clientId, challenge);
    const code = await approve(person, consent.query);

    return await exchangeCode(clientId, code, verifier);
}

function callTool(accessToken: string | null, name: string, args: Record<string, unknown>) {
    const headers = new Headers({
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
    });

    if (accessToken !== null) {
        headers.set("authorization", `Bearer ${accessToken}`);
    }

    return handleMcpRequest(
        new Request(MCP_RESOURCE, {
            method: "POST",
            headers,
            body: JSON.stringify({
                jsonrpc: "2.0",
                id: 1,
                method: "tools/call",
                params: { name, arguments: args },
            }),
        }),
    );
}

/** The tool's text, from a JSON body or the one event of a short SSE response. */
async function readToolText(response: Response): Promise<{ text: string; isError: boolean }> {
    const body = await response.text();
    let json = body;

    if (body.startsWith("{") === false) {
        const eventLine = body.split("\n").find((line) => line.startsWith(SSE_DATA_PREFIX)) ?? "";
        json = eventLine.slice(SSE_DATA_PREFIX.length);
    }

    const result = toolResultSchema.parse(JSON.parse(json)).result;

    return { text: result.content[0]?.text ?? "", isError: result.isError === true };
}

async function createVideo(userId: string, title: string): Promise<string> {
    const videoId = randomUUID();
    await db.insert(videos).values({
        id: videoId,
        userId,
        title,
        source: "upload",
        requestedClipCount: 1,
        status: "done",
    });

    return videoId;
}

afterAll(async () => {
    await db.$client.end();
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe("connecting Claude", () => {
    it("asks the signed-in person for consent before Claude gets a code", async () => {
        const person = await signIn();
        const clientId = await registerClaude();

        const consent = await authorize(person, clientId, "a".repeat(43));

        expect(consent.status).toBe(HTTP_FOUND);
        expect(consent.pathname).toBe("/oauth/consent");
    });

    it("refuses to authorize or approve Claude while an admin visits the account", async () => {
        const customer = await signIn();
        const visit = await startAdminVisit(customer.userId);
        const clientId = await registerClaude();
        const customerConsent = await authorize(customer, clientId, "a".repeat(43));
        const approveHeaders = new Headers(visit.cookies);
        approveHeaders.set("content-type", "application/json");

        const visitAuthorize = await authorize(visit, clientId, "a".repeat(43));
        const visitApprove = await auth.handler(
            new Request(`${APP_ORIGIN}/api/auth/oauth2/consent`, {
                method: "POST",
                headers: approveHeaders,
                body: JSON.stringify({ accept: true, oauth_query: customerConsent.query }),
            }),
        );

        expect(visitAuthorize.status).toBe(HTTP_FORBIDDEN);
        expect(visitApprove.status).toBe(HTTP_FORBIDDEN);
    });
});

async function queueRankings(userId: string, count: number): Promise<Array<string>> {
    const batches = Array.from({ length: count }, (_entry, index) => ({
        userId,
        id: randomUUID(),
        format: "ranking" as const,
        status: "queued" as const,
        number: index + 1,
    }));
    const links = batches.map(({ id }) => ({ sessionId: id, videoId: randomUUID() }));
    await db.transaction(async (transaction) => {
        await transaction.insert(editSessions).values(batches);
        await transaction.insert(videos).values(
            links.map(({ videoId }) => ({
                id: videoId,
                userId,
                title: "Ferramentas",
                source: "upload" as const,
                purpose: "format" as const,
                requestedClipCount: 0,
                status: "done" as const,
            })),
        );
        await transaction.insert(editSessionVideos).values(links);
    });

    return batches.map(({ id }) => id);
}

describe("handleMcpRequest", () => {
    it("loads the requested skill beyond the first queue page and acknowledges only that batch", async () => {
        const person = await signIn();
        const stranger = await signIn();
        const number = MAX_QUEUED_SESSIONS_FOR_CLAUDE + 1;
        const batchIds = await queueRankings(person.userId, number);
        const selection = { batch: `Ranking #${number}` };
        const otherToken = await connectClaude(stranger);
        const hidden = await readToolText(await callTool(otherToken, "list_edit_queue", selection));
        expect(JSON.parse(hidden.text)).toEqual([]);

        const token = await connectClaude(person);
        const overview = await readToolText(await callTool(token, "list_edit_queue", {}));
        expect(JSON.parse(overview.text)).toHaveLength(MAX_QUEUED_SESSIONS_FOR_CLAUDE);
        const answer = await readToolText(await callTool(token, "list_edit_queue", selection));
        expect(JSON.parse(answer.text)).toEqual([
            expect.objectContaining({
                sessionId: batchIds.at(-1),
                skill: expect.objectContaining({
                    tool: "create_ranking_edit",
                    instructions: expect.stringContaining("ranking-v2"),
                }),
            }),
        ]);
        const rows = await db
            .select()
            .from(editSessions)
            .where(eq(editSessions.userId, person.userId));
        expect(
            rows.filter((row) => row.claudeReceivedAt !== null).map((row) => row.number),
        ).toEqual([number]);
    });

    it("does not fall back to the full queue for an invalid batch reference", async () => {
        const token = await connectClaude(await signIn());
        const answer = await readToolText(
            await callTool(token, "list_edit_queue", { batch: "Ranking #0" }),
        );
        expect(answer.isError).toBe(true);
    });

    it("answers a call without a token with the sign-in challenge", async () => {
        const response = await callTool(null, "list_my_videos", {});

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
        expect(response.headers.get("www-authenticate")).toContain("resource_metadata");
    });

    it("lists only the person's own videos", async () => {
        const person = await signIn();
        const stranger = await signIn();
        await createVideo(person.userId, "Podcast da Ana");
        await createVideo(stranger.userId, "Vídeo de outra pessoa");
        const accessToken = await connectClaude(person);

        const { text } = await readToolText(await callTool(accessToken, "list_my_videos", {}));

        expect(text).toContain("Podcast da Ana");
        expect(text).not.toContain("Vídeo de outra pessoa");
    });

    it("checks the purchase on every skill request, including after a refund", async () => {
        const person = await signIn();
        const token = await connectClaude(person);
        const productId = randomUUID();
        const products = [{ id: productId }];
        const id = randomUUID();
        const settings = environmentModule.getEnvironment();
        vi.spyOn(environmentModule, "getEnvironment").mockReturnValue({
            ...settings,
            HUBLA_PRODUCT_ID: productId,
            HUBLA_WEBHOOK_TOKEN: "test-hubla-webhook-token",
        });
        const [sessionId] = await queueRankings(person.userId, 1);
        const selection = { batch: "Ranking #1" };
        expect((await callTool(token, "list_edit_queue", selection)).status).toBe(HTTP_FORBIDDEN);
        await applyHublaPurchase(
            {
                type: HUBLA_PAYMENT_SUCCEEDED,
                version: "2.0.0",
                event: {
                    products,
                    invoice: { id, status: "paid", payer: { email: person.email } },
                },
            },
            productId,
        );
        const result = await readToolText(await callTool(token, "list_edit_queue", selection));
        expect(result.isError).toBe(false);
        expect(JSON.parse(result.text)).toMatchObject([
            { sessionId, skill: { tool: "create_ranking_edit" } },
        ]);
        await applyHublaPurchase(
            {
                type: HUBLA_INVOICE_REFUNDED,
                version: "2.0.0",
                event: { products, invoice: { id, status: "refunded" } },
            },
            productId,
        );
        expect((await callTool(token, "list_edit_queue", selection)).status).toBe(HTTP_FORBIDDEN);
    });

    it("lets the same connected account use the editor after receiving trial access", async () => {
        const person = await signIn();
        await createVideo(person.userId, "Vídeo de teste");
        const accessToken = await connectClaude(person);
        const hublaEnvironment = {
            ...environmentModule.getEnvironment(),
            HUBLA_PRODUCT_ID: "test-editor-product",
            HUBLA_WEBHOOK_TOKEN: "test-hubla-webhook-token",
        };
        const environment = vi.spyOn(environmentModule, "getEnvironment");
        environment.mockReturnValue(hublaEnvironment);

        const denied = await callTool(accessToken, "list_my_videos", {});
        expect(denied.status).toBe(HTTP_FORBIDDEN);

        environment.mockReturnValue({
            ...hublaEnvironment,
            EDITOR_TRIAL_EMAILS: [person.email],
            EDITOR_TRIAL_EXPIRES_AT: Date.now() + TRIAL_WINDOW_MILLISECONDS,
        });
        const answer = await readToolText(await callTool(accessToken, "list_my_videos", {}));
        expect(answer.isError).toBe(false);
        expect(answer.text).toContain("Vídeo de teste");
    });

    it("previews only the kept words at their exact edited times", async () => {
        const person = await signIn();
        const token = await connectClaude(person);
        const videoId = await createVideo(person.userId, "Comparação");
        await db.update(videos).set({ durationSeconds: 6 }).where(eq(videos.id, videoId));
        await db.insert(transcripts).values({
            videoId,
            words: [
                { text: "Olá", startSeconds: 1, endSeconds: 1.5 },
                { text: "Repetir", startSeconds: 3, endSeconds: 3.5 },
                { text: "Mundo", startSeconds: 5, endSeconds: 5.5 },
            ],
        });
        const answer = await readToolText(
            await callTool(token, "get_video_transcript", {
                videoId,
                takes: [
                    { start: 1, end: 2 },
                    { start: 5, end: 6 },
                ],
            }),
        );
        expect(JSON.parse(answer.text)).toEqual({
            duration: 2,
            words: [
                { text: "Olá", start: 0, end: 0.5 },
                { text: "Mundo", start: 1, end: 1.5 },
            ],
        });
    });

    it("keeps raw words but refuses a preview without a duration or beyond the source", async () => {
        const person = await signIn();
        const token = await connectClaude(person);
        const videoId = await createVideo(person.userId, "Short video");
        const words = [{ text: "Oi", startSeconds: 0, endSeconds: 0.5 }];
        await db.insert(transcripts).values({ videoId, words });
        const preview = { videoId, takes: [{ start: 0, end: 2 }] };
        const raw = await readToolText(await callTool(token, "get_video_transcript", { videoId }));
        expect(JSON.parse(raw.text)).toEqual(words);

        const missing = await readToolText(await callTool(token, "get_video_transcript", preview));
        expect(missing.isError).toBe(true);
        await db.update(videos).set({ durationSeconds: 1 }).where(eq(videos.id, videoId));
        const tooLong = await readToolText(await callTool(token, "get_video_transcript", preview));
        expect(tooLong.isError).toBe(true);
        expect(tooLong.text).toContain("after the video ends");
    });

    it("refuses another person's transcript as if the video did not exist", async () => {
        const person = await signIn();
        const stranger = await signIn();
        const strangerVideoId = await createVideo(stranger.userId, "Vídeo de outra pessoa");
        const accessToken = await connectClaude(person);

        const answer = await readToolText(
            await callTool(accessToken, "get_video_transcript", { videoId: strangerVideoId }),
        );

        expect(answer).toEqual({ text: "Video not found.", isError: true });
    });

    it("rejects a valid token after the account is banned", async () => {
        const person = await signIn();
        const accessToken = await connectClaude(person);
        await db.update(user).set({ banned: true }).where(eq(user.id, person.userId));

        const response = await callTool(accessToken, "list_my_videos", {});

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
    });

    it("stops answering Claude after the person changes the password", async () => {
        const person = await signIn();
        const accessToken = await connectClaude(person);

        await auth.api.changePassword({
            body: {
                currentPassword: person.password,
                newPassword: `nova-${randomUUID()}`,
                revokeOtherSessions: true,
            },
            headers: person.cookies,
        });
        const response = await callTool(accessToken, "list_my_videos", {});

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
    });

    it("stops answering Claude after the person resets the password", async () => {
        const person = await signIn();
        const accessToken = await connectClaude(person);
        const resetToken = randomUUID();
        const authContext = await auth.$context;
        await authContext.internalAdapter.createVerificationValue({
            identifier: `reset-password:${resetToken}`,
            value: person.userId,
            expiresAt: new Date(Date.now() + RESET_TOKEN_LIFETIME_MILLISECONDS),
        });

        await auth.api.resetPassword({
            body: { newPassword: `nova-${randomUUID()}`, token: resetToken },
            headers: new Headers({ [CLIENT_IP_HEADER]: uniqueClientIp() }),
        });
        const response = await callTool(accessToken, "list_my_videos", {});

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
    });

    it("stops answering Claude after an admin ends the person's sessions", async () => {
        const person = await signIn();
        const accessToken = await connectClaude(person);
        const admin = await signInAsAdmin();

        await auth.api.revokeUserSessions({
            body: { userId: person.userId },
            headers: admin.cookies,
        });
        const response = await callTool(accessToken, "list_my_videos", {});

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
    });

    it("stops answering a disconnected Claude at once", async () => {
        const person = await signIn();
        const accessToken = await connectClaude(person);
        await disconnectClaude(person.userId);

        const response = await callTool(accessToken, "list_my_videos", {});

        expect(response.status).toBe(HTTP_UNAUTHORIZED);
    });

    it("queues no hacking edit outside an older batch", async () => {
        const person = await signIn();
        const videoId = await createVideo(person.userId, "Ranking");
        const accessToken = await connectClaude(person);

        const answer = await readToolText(
            await callTool(accessToken, "create_hacking_edit", {
                videoId,
                title: "Ranking",
                takes: [{ start: 0, end: 5 }],
                topic: "Ferramentas de edição",
                items: [
                    { position: 2, at: 1, label: "CapCut", marker: "CC" },
                    { position: 1, at: 3, label: "Editor Oculto", marker: "EO" },
                ],
            }),
        );

        expect(answer.isError).toBe(true);
        expect(answer.text).toContain("no longer takes new edits");
        expect(await db.select().from(edits).where(eq(edits.videoId, videoId))).toHaveLength(0);
    });

    for (const { format, tool, fields } of EDIT_TOOL_CASES) {
        it(`queues ${format} through the connected Claude tool`, async () => {
            const person = await signIn();
            const videoId = await createVideo(person.userId, "Comparison");
            await db
                .update(videos)
                .set({
                    sourcePath: `videos/${videoId}/source.mp4`,
                    sourceBytes: 1_000,
                    durationSeconds: 10,
                })
                .where(eq(videos.id, videoId));
            await db
                .insert(transcripts)
                .values({ videoId, words: [{ text: "Bom", startSeconds: 1, endSeconds: 1.5 }] });
            const accessToken = await connectClaude(person);
            const answer = await readToolText(
                await callTool(accessToken, tool, {
                    videoId,
                    title: "Comparison",
                    takes: [{ start: 0, end: 5 }],
                    ...fields,
                }),
            );

            expect(answer.isError).toBe(false);
            const result = z
                .object({ editId: z.uuid(), status: z.literal("queued") })
                .parse(JSON.parse(answer.text));
            const edit = await readToolText(
                await callTool(accessToken, "get_edit", { editId: result.editId }),
            );
            expect(JSON.parse(edit.text)).toMatchObject({ format, status: "queued" });
        });
    }
});

describe("handleMcpRequest during maintenance", () => {
    afterEach(async () => {
        await db.delete(appSwitches).where(eq(appSwitches.key, "maintenance-mode"));
    });

    it("refuses a connected Claude while maintenance is on", async () => {
        const person = await signIn();
        const accessToken = await connectClaude(person);
        await saveAppSwitch({ key: "maintenance-mode", isEnabled: true, adminId: person.userId });

        const response = await callTool(accessToken, "list_my_videos", {});

        expect(response.status).toBe(HTTP_SERVICE_UNAVAILABLE);
    });

    it("lets an admin's Claude through while maintenance is on", async () => {
        const person = await signIn();
        await db.update(user).set({ role: ADMIN_ROLE }).where(eq(user.id, person.userId));
        const accessToken = await connectClaude(person);
        await saveAppSwitch({ key: "maintenance-mode", isEnabled: true, adminId: person.userId });

        const answer = await readToolText(await callTool(accessToken, "list_my_videos", {}));

        expect(answer.isError).toBe(false);
    });
});
