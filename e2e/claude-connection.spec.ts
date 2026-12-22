import { createHash, randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import type { APIRequestContext, Page } from "@playwright/test";
import { z } from "zod";
import { expectNoAccessibilityViolations } from "./support/accessibility";
import { createTestAccount, openPage, signUp, useOwnClientAddress } from "./support/accounts";

const CLAUDE_CALLBACK = "https://claude.ai/api/mcp/auth_callback";
const CLAUDE_CALLBACK_HEADING = "Claude callback received";
const registeredClientSchema = z.object({ client_id: z.string() });
const tokenSchema = z.object({ access_token: z.string().min(1) });
const batchSchema = z
    .array(
        z.object({
            sessionId: z.uuid(),
            skill: z.object({
                tool: z.string().trim().min(1),
                instructions: z.string().min(1),
            }),
            videos: z.array(z.object({ videoId: z.uuid(), isTranscribed: z.literal(true) })).min(1),
        }),
    )
    .min(1);
const queuedEditSchema = z.object({ editId: z.uuid() });
const toolResultSchema = z.object({
    result: z.object({
        content: z.array(z.object({ text: z.string() })).min(1),
        isError: z.boolean().optional(),
    }),
});
const runFixture = promisify(execFile);

interface ClaudeAuthorization {
    url: string;
    clientId: string;
    verifier: string;
}

/** What claude.ai does on "Add custom connector": register itself, then send the person here. */
async function startClaudeAuthorization(
    request: APIRequestContext,
    origin: string,
    clientAddress: string,
): Promise<ClaudeAuthorization> {
    const registration = await request.post(`${origin}/api/auth/oauth2/register`, {
        headers: { "x-real-ip": clientAddress },
        data: {
            client_name: "Claude",
            redirect_uris: [CLAUDE_CALLBACK],
            token_endpoint_auth_method: "none",
            grant_types: ["authorization_code", "refresh_token"],
            response_types: ["code"],
        },
    });
    await expect(registration).toBeOK();
    const { client_id: clientId } = registeredClientSchema.parse(await registration.json());
    const verifier = randomBytes(32).toString("base64url");
    const query = new URLSearchParams({
        response_type: "code",
        client_id: clientId,
        redirect_uri: CLAUDE_CALLBACK,
        scope: "openid profile offline_access",
        state: "state-1",
        code_challenge: createHash("sha256").update(verifier).digest("base64url"),
        code_challenge_method: "S256",
        resource: `${origin}/api/mcp`,
    });

    return { url: `${origin}/api/auth/oauth2/authorize?${query}`, clientId, verifier };
}

/** claude.ai stands in for itself: the callback is answered here, never sent out. */
async function catchClaudeCallbacks(page: Page): Promise<Array<string>> {
    const callbacks: Array<string> = [];
    await page.route("https://claude.ai/**", async (route) => {
        callbacks.push(route.request().url());
        await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `<title>Claude</title><h1>${CLAUDE_CALLBACK_HEADING}</h1>`,
        });
    });

    return callbacks;
}

async function approveClaudeConnection(page: Page): Promise<void> {
    await page.getByRole("button", { name: "Permitir acesso" }).click();
    await expect(page.getByRole("heading", { name: CLAUDE_CALLBACK_HEADING })).toBeVisible();
}

test("connects Claude after consent and disconnects it from Integrations", async ({
    page,
    request,
}) => {
    const clientAddress = await useOwnClientAddress(page);
    await signUp(page, createTestAccount());
    const origin = new URL(page.url()).origin;
    const callbacks = await catchClaudeCallbacks(page);

    const authorization = await startClaudeAuthorization(request, origin, clientAddress);
    await page.goto(authorization.url, {
        waitUntil: "networkidle",
    });
    await expect(page.getByRole("heading", { name: "Conectar o seu editor" })).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await approveClaudeConnection(page);
    expect(callbacks[0]).toContain("code=");

    await openPage(page, "/account");
    await page.getByRole("link", { name: "Gerenciar a conexão com o seu editor" }).click();
    await expect(page.getByText("Editor conectado")).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await page.getByRole("button", { name: "Desconectar" }).click();
    await page.getByRole("button", { name: "Desconectar editor" }).click();
    await expect(page.getByText("Esperando o seu editor se conectar")).toBeVisible();
});

test("signs a signed-out person in before asking for consent", async ({
    page,
    browser,
    request,
}) => {
    await useOwnClientAddress(page);
    const account = createTestAccount();
    await signUp(page, account);
    const origin = new URL(page.url()).origin;
    const signedOut = await browser.newContext();
    const signedOutPage = await signedOut.newPage();
    const clientAddress = await useOwnClientAddress(signedOutPage);

    const authorization = await startClaudeAuthorization(request, origin, clientAddress);
    await signedOutPage.goto(authorization.url, {
        waitUntil: "networkidle",
    });
    await expect(
        signedOutPage.getByRole("heading", { name: "Entre para conectar o seu editor" }),
    ).toBeVisible();
    await expectNoAccessibilityViolations(signedOutPage);
    await signedOutPage.getByLabel("Email").fill(account.email);
    await signedOutPage.getByLabel("Senha", { exact: true }).fill(account.password);
    await signedOutPage.getByRole("button", { name: "Entrar" }).click();

    await expect(
        signedOutPage.getByRole("heading", { name: "Conectar o seu editor" }),
    ).toBeVisible();
    await signedOut.close();
});

const EDITABLE_FORMATS = {
    Contraste: "create_contrast_edit",
    "Dinâmico gamificado": "create_gamified_edit",
    Ranking: "create_ranking_edit",
    Yap: "create_yap_edit",
    "Legenda Dinâmica": "create_dynamic_captions_edit",
    "Tela dividida": "create_split_screen_edit",
};
const FORMATS_TESTED_FROM_LESSONS = new Set(["Yap", "Legenda Dinâmica", "Tela dividida"]);
const PREPARE_REQUEST_LABEL = "Preparar pedido para o seu editor";
const UPLOAD_FIXTURE = "media/viral-formats/contrast-example.mp4";

async function exchangeClaudeToken(
    request: APIRequestContext,
    authorization: ClaudeAuthorization,
    callback: string,
): Promise<string> {
    const { url, clientId, verifier } = authorization;
    const origin = new URL(url).origin;
    const code = z.string().min(1).parse(new URL(callback).searchParams.get("code"));
    const response = await request.post(`${origin}/api/auth/oauth2/token`, {
        form: {
            grant_type: "authorization_code",
            code,
            redirect_uri: CLAUDE_CALLBACK,
            client_id: clientId,
            code_verifier: verifier,
            resource: `${origin}/api/mcp`,
        },
    });
    await expect(response).toBeOK();
    return tokenSchema.parse(await response.json()).access_token;
}

async function callClaudeTool(
    request: APIRequestContext,
    connection: { url: string; token: string },
    tool: { name: string; arguments: Record<string, unknown> },
): Promise<unknown> {
    const response = await request.post(connection.url, {
        headers: {
            accept: "application/json, text/event-stream",
            authorization: `Bearer ${connection.token}`,
        },
        data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: tool },
    });
    await expect(response).toBeOK();
    const body = await response.text();
    let json = body;

    if (body.startsWith("{") === false) {
        const event = body.split("\n").find((line) => line.startsWith("data: "));
        json = z.string().parse(event).slice(6);
    }
    const { result } = toolResultSchema.parse(JSON.parse(z.string().parse(json)));
    const toolText = z.string().parse(result.content[0]?.text);
    expect(result.isError, toolText).not.toBe(true);
    return JSON.parse(toolText);
}

async function runEditFixture(task: string, id: string): Promise<void> {
    await runFixture("bun", ["e2e/support/prepare-edit-fixture.ts", task, id], { timeout: 35_000 });
}

async function verifyRetryAndDownload(page: Page, editId: string): Promise<void> {
    await expect(page.getByText("Editando", { exact: true })).toBeVisible();
    await runEditFixture("fail-render", editId);
    await expect(page.getByText("Precisa de atenção", { exact: true })).toBeVisible({
        timeout: 15_000,
    });
    await expect(
        page.getByText("Tente de novo no vídeo com erro ou reenvie o pedido ao seu editor."),
    ).toBeVisible();
    await expect(page.getByText(/Ele está editando/u)).toHaveCount(0);
    await page.getByRole("button", { name: "Tentar de novo: Contraste de teste" }).click();
    await expect(page.getByText("Editando", { exact: true })).toBeVisible();
    await runEditFixture("retry-render", editId);
    await expect(page.getByText("Pronto para baixar", { exact: true })).toBeVisible({
        timeout: 15_000,
    });
    await expect(page.getByText("1 de 1 pronta")).toBeVisible();
    const [archive] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("link", { name: "Baixar a edição pronta" }).click(),
    ]);
    expect(archive.suggestedFilename()).toMatch(/\.zip$/u);
    const archiveBytes = await readFile(await archive.path());
    expect(archiveBytes.toString("ascii", 0, 2)).toBe("PK");
    const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("link", { name: "Baixar edição" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("Contraste de teste.mp4");
    const bytes = await readFile(await download.path());
    expect(bytes.byteLength).toBeGreaterThan(1_024);
    expect(bytes.toString("ascii", 4, 8)).toBe("ftyp");
    await runEditFixture("verify-milestones", editId);
}

async function checkBatchSkill(
    page: Page,
    request: APIRequestContext,
    connection: { url: string; token: string; format: string; tool: string; sessionId: string },
): Promise<void> {
    if (connection.format === "Contraste") {
        const missingBatch = await callClaudeTool(request, connection, {
            name: "list_edit_queue",
            arguments: { batch: "Contraste #2" },
        });
        expect(missingBatch).toEqual([]);
        await page.reload();
        await expect(page.getByText("Envie o pedido no seu editor", { exact: true })).toBeVisible();
    }

    const [batch] = batchSchema.parse(
        await callClaudeTool(request, connection, {
            name: "list_edit_queue",
            arguments: { batch: `${connection.format} #1` },
        }),
    );
    const video = batch?.videos[0];

    if (batch === undefined || video === undefined) {
        throw new Error("Claude did not receive the uploaded video");
    }

    expect(batch.sessionId).toBe(connection.sessionId);
    expect(batch.skill.tool).toBe(connection.tool);
    if (connection.format !== "Contraste") {
        return;
    }

    await page.reload();
    await expect(page.getByText("Recebido pelo seu editor", { exact: true })).toBeVisible();
    const takes = [{ start: 0, end: 1 }];
    const preview = await callClaudeTool(request, connection, {
        name: "get_video_transcript",
        arguments: { videoId: video.videoId, takes },
    });
    expect(preview).toEqual({ duration: 1, words: [{ text: "Exemplo", start: 0, end: 0.5 }] });

    const { editId } = queuedEditSchema.parse(
        await callClaudeTool(request, connection, {
            name: batch.skill.tool,
            arguments: {
                sessionId: batch.sessionId,
                videoId: video.videoId,
                title: "Contraste de teste",
                takes,
                topic: "Exemplo",
                comparisons: [{ start: 0, end: 1, label: "Primeira opção", verdict: "good" }],
            },
        }),
    );
    await page.reload();
    await verifyRetryAndDownload(page, editId);
    await verifyEditLibrary(page);
}

async function verifyEditLibrary(page: Page): Promise<void> {
    await openPage(page, "/edits");
    const list = page.getByRole("region", { name: /^Edições/u });
    await list.getByRole("link", { name: "Contraste de teste", exact: true }).click();

    const preview = page.getByRole("region", { name: "Contraste de teste", exact: true });
    await expect(preview).toBeVisible();
    await expect(preview.getByRole("link", { name: "Baixar vídeo" })).toHaveAttribute(
        "href",
        /\/api\/edits\/[^/]+\/file\?download=1$/u,
    );
    await expect(preview.getByRole("link", { name: "Abrir lote" })).toBeVisible();
    await expectNoAccessibilityViolations(page);
}

async function verifyEnlargedBatch(page: Page): Promise<void> {
    await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
    });
    const widths = [320, 375, 768, 1280];
    const main = page.getByRole("main");
    const navigation = page.getByRole("navigation", { name: "Você está em" });
    const copy = page.getByRole("button", { name: "Copiar pedido" });
    for (const width of widths) {
        await page.setViewportSize({ width, height: 780 });
        for (const region of [main, navigation, copy]) {
            expect(
                await region.evaluate((node) => node.scrollWidth - node.clientWidth),
            ).toBeLessThanOrEqual(1);
        }
    }

    await page.evaluate(() => {
        document.documentElement.style.removeProperty("font-size");
    });
    await page.setViewportSize({ width: 320, height: 780 });
}

async function verifyFilePickerFocus(page: Page): Promise<void> {
    await page.emulateMedia({ forcedColors: "active" });
    const uploads = page.getByRole("region", { name: "Vídeos do lote" });
    const backLink = uploads.locator("../..").getByRole("link", { name: "Minhas edições" });
    await backLink.focus();
    await page.keyboard.press("Tab");

    const fileInput = page.getByLabel("Selecionar vídeos");
    await expect(fileInput).toBeFocused();
    const dropzone = fileInput.locator("..");
    await expect(dropzone).toHaveCSS("outline-style", "solid");
    await expect(dropzone).toHaveCSS("outline-width", "2px");
    await page.emulateMedia({ forcedColors: "none" });
}

async function verifyVideoDeletion(page: Page): Promise<void> {
    const title = "entrevista-para-o-editor-oculto-camera-dois-versao-final-tomada-07";
    const uploads = page.getByRole("region", { name: "Vídeos do lote" });
    const trigger = uploads.getByRole("button", { name: `Excluir vídeo ${title}` });
    const confirmation = page.getByRole("alertdialog", { name: "Excluir vídeo?" });

    await page.getByLabel("Selecionar vídeos").setInputFiles({
        name: `${title}.mp4`,
        mimeType: "video/mp4",
        buffer: await readFile(UPLOAD_FIXTURE),
    });
    const videoTitle = uploads.getByText(title, { exact: true });
    await expect(videoTitle).toHaveCSS("overflow-wrap", "anywhere", { timeout: 15_000 });
    expect(await videoTitle.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);

    await trigger.press("Enter");
    await expect(confirmation.getByRole("button", { name: "Cancelar" })).toBeFocused();
    await expect(confirmation).toContainText("será apagado do Editor Oculto");
    await expectNoAccessibilityViolations(page);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(videoTitle).toBeVisible();

    await trigger.press("Enter");
    await confirmation.getByRole("button", { name: "Excluir vídeo", exact: true }).press("Enter");
    await expect(page.getByLabel("Selecionar vídeos")).toBeVisible();
    await expect(uploads.getByRole("heading", { name: "Vídeos do lote" })).toBeFocused();
}

async function chooseEditFormat(page: Page, format: string): Promise<void> {
    if (FORMATS_TESTED_FROM_LESSONS.has(format) === true) {
        await openLessonWorkspace(page, format);
        return;
    }

    await openPage(page, "/formats");
    await page
        .getByRole("navigation", { name: "Formatos" })
        .getByRole("link", { name: format, exact: true })
        .click();
    await expect(page).toHaveURL(/\/formats\?/u);
    await page
        .getByRole("region", { name: format })
        .getByRole("button", { name: "Usar este formato" })
        .click();
}

async function openLessonWorkspace(page: Page, format: string): Promise<void> {
    await openPage(page, "/lessons");
    await page
        .getByRole("group", { name: "Formato da aula" })
        .getByText(format, { exact: true })
        .click();
    const lesson = page.getByRole("article", { name: format, exact: true });
    const nextStep = lesson.getByRole("button", { name: "Próximo passo" });
    await nextStep.click();
    await nextStep.click();
    await lesson.getByRole("button", { name: "Usar formato" }).click();
}

for (const [format, tool] of Object.entries(EDITABLE_FORMATS)) {
    test(`opens a ${format} batch and sends its uploaded video to Claude`, async ({
        page,
        request,
    }) => {
        if (format === "Contraste") {
            test.setTimeout(90_000);
        }

        const clientAddress = await useOwnClientAddress(page);
        await signUp(page, createTestAccount());
        const origin = new URL(page.url()).origin;
        const callbacks = await catchClaudeCallbacks(page);
        const authorization = await startClaudeAuthorization(request, origin, clientAddress);
        await page.goto(authorization.url, {
            waitUntil: "networkidle",
        });
        await approveClaudeConnection(page);

        await chooseEditFormat(page, format);

        await expect(page).toHaveURL(/\/edits\/[^/?#]+\/?$/);
        await expect(page.getByRole("heading", { name: format, exact: true })).toBeVisible();
        if (format === "Ranking") {
            const workspaceUrl = page.url();
            await openLessonWorkspace(page, format);
            await expect(page).toHaveURL(workspaceUrl);
        }

        if (format === "Contraste") {
            await page.setViewportSize({ width: 1440, height: 900 });
            const videoPanel = page.getByRole("region", { name: "Vídeos do lote" });
            const claudePanel = page.getByRole("region", { name: "Enviar para o seu editor" });
            const [videoBounds, claudeBounds] = await Promise.all([
                videoPanel.boundingBox(),
                claudePanel.boundingBox(),
            ]);
            expect(videoBounds?.y).toBe(claudeBounds?.y);
            expect(videoBounds?.height).toBe(claudeBounds?.height);
            await expect(page.getByRole("main")).toHaveCSS("overscroll-behavior-y", "none");
            expect(
                await page
                    .getByRole("main")
                    .evaluate((node) => node.scrollHeight - node.clientHeight),
            ).toBe(0);
        }

        const prepareRequest = page.getByRole("button", { name: PREPARE_REQUEST_LABEL });
        await prepareRequest.click();
        await expect(
            page.getByText("Adicione pelo menos um vídeo para preparar o pedido."),
        ).toBeFocused();

        if (format === "Dinâmico gamificado") {
            await page.setViewportSize({ width: 320, height: 780 });
            await verifyFilePickerFocus(page);
            await verifyVideoDeletion(page);
            await page
                .getByLabel("Ajuste para o formato (opcional)")
                .fill("Use legendas amarelas.");
            await page.getByRole("button", { name: "Salvar ajuste" }).click();
            await expect(page.getByText("Use legendas amarelas.")).toBeVisible();
        }

        await expectNoAccessibilityViolations(page);
        await page.getByLabel("Selecionar vídeos").setInputFiles(UPLOAD_FIXTURE);
        await expect(page.getByLabel("Adicionar vídeos")).toBeVisible();
        await expect(page.getByText("Depois, copie o pedido e envie no seu editor.")).toBeVisible();
        await prepareRequest.click();
        await expect(page.getByText("Preparando os vídeos", { exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Copiar pedido" })).toHaveCount(0);
        const firstBatchId = z.uuid().parse(new URL(page.url()).pathname.split("/").at(-1));
        await runEditFixture("finish-transcription", firstBatchId);
        await expect(
            page.getByText(
                `Edite o lote “${format} #1” do Editor Oculto com o estilo e os ajustes salvos.`,
            ),
        ).toBeVisible();
        await expect(page.getByRole("button", { name: "Copiar pedido" })).toBeVisible();
        await expect(
            page.getByText("Cole na conversa deste formato no seu editor e envie."),
        ).toBeVisible();
        await expect(page.getByText("Envie o pedido no seu editor", { exact: true })).toBeVisible();

        if (format === "Dinâmico gamificado") {
            await expect(
                page.getByRole("heading", { name: "Envie o pedido ao seu editor" }),
            ).toBeFocused();
            await verifyEnlargedBatch(page);
            await page.getByLabel("Anexar arquivo").setInputFiles(UPLOAD_FIXTURE);
            await expect(page.getByText("contrast-example.mp4", { exact: true })).toBeVisible();
            await expect(page.getByText("Use legendas amarelas.")).toBeVisible();
            await page.reload();
            await expect(page.getByText("Use legendas amarelas.")).toBeVisible();
            const workspaceUrl = page.url();
            await page.getByRole("button", { name: "Adicionar novo lote" }).click();
            await expect(
                page.getByRole("heading", { name: "Enviar para o seu editor" }),
            ).toBeVisible();
            await expect(page).toHaveURL(workspaceUrl);
            await expect(page.getByText("Use legendas amarelas.")).toBeVisible();
            await expect(page.getByText("contrast-example.mp4", { exact: true })).toBeVisible();
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
            await page.setViewportSize({ width: 1440, height: 900 });
            const sidebar = page.getByRole("complementary", { name: "Barra lateral", exact: true });
            await expect(sidebar.getByRole("link", { name: format, exact: true })).toHaveCount(0);
            await expect(sidebar.getByRole("link", { name: "Minhas edições" })).toHaveAttribute(
                "aria-current",
                "location",
            );
            await expectNoAccessibilityViolations(page);
        }

        const token = await exchangeClaudeToken(
            request,
            authorization,
            z.string().parse(callbacks[0]),
        );
        await checkBatchSkill(page, request, {
            url: `${origin}/api/mcp`,
            token,
            format,
            tool,
            sessionId: firstBatchId,
        });
    });
}

test("refuses a consent page whose request was changed", async ({ page }) => {
    await useOwnClientAddress(page);
    await signUp(page, createTestAccount());

    await openPage(page, "/oauth/consent?client_id=outro&sig=forjada");

    await expect(page.getByRole("heading", { name: "Este pedido expirou" })).toBeVisible();
});
