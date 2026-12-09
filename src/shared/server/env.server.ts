import os from "node:os";
import path from "node:path";
import { config } from "dotenv";
import { z } from "zod";

// Docker passes variables directly; locally they come from the .env file.
config({ path: ".env", quiet: true });

const PRODUCTION = "production";
const WEB_ROLE = "web";
const PROCESS_ROLES = [WEB_ROLE, "worker"] as const;
const SECURE_PROTOCOL = "https:";
export const BYTES_PER_GIBIBYTE = 1024 ** 3;
const HEADER_NAME_PATTERN = /^[a-z0-9-]+$/;
const DEFAULT_WORK_DIRECTORY = path.join(os.tmpdir(), "nelcota-work");
const DEFAULT_DEEPSEEK_MODEL = "deepseek-flash";
const RETIRED_DEEPSEEK_CHAT_MODEL = "deepseek-chat";
const STORAGE_DRIVERS = ["disk", "r2"] as const;
// The account id goes into the endpoint host, so it must be exactly what Cloudflare issues.
const R2_ACCOUNT_ID_PATTERN = /^[a-f0-9]{32}$/;
const R2_VARIABLE_NAMES = [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET",
] as const;

function toUndefinedWhenEmpty(value: string | undefined): string | undefined {
    if (value === undefined || value.length === 0) {
        return undefined;
    }

    return value;
}

/** `.env` files leave unused keys as "", which means "not configured". */
const optionalTextSchema = z.string().trim().optional().transform(toUndefinedWhenEmpty);

const editorTrialEmailsSchema = optionalTextSchema
    .transform((emails) => emails?.split(","))
    .pipe(z.array(z.string().trim().toLowerCase().pipe(z.email())).min(1).optional());

function resolveDeepSeekModel(model: string): string {
    // Existing deployments may still explicitly set the retired alias.
    if (model === RETIRED_DEEPSEEK_CHAT_MODEL) {
        return DEFAULT_DEEPSEEK_MODEL;
    }

    return model;
}

const baseEnvironmentSchema = z.object({
    NODE_ENV: z.string().optional(),
    // Dockerfile.worker sets "worker". The web server, the default, is the one that serves
    // visitors, so the production checks that only it needs run unless a process says otherwise.
    PROCESS_ROLE: z.enum(PROCESS_ROLES).default(WEB_ROLE),
    DATABASE_URL: z.string().min(1),
    // Connections the app's own pool may open (pg-boss keeps a separate pool). Unset: the worker
    // gets one per locked run plus room for queries, the web server node-postgres's default.
    DATABASE_POOL_SIZE: optionalTextSchema.pipe(
        z.coerce.number<string>().int().min(4).max(50).optional(),
    ),
    STORAGE_DIR: z.string().min(1),
    // The worker's scratch space (downloads, audio chunks, renders before they are stored).
    // Replicas may share it: a worker start removes only workspaces no worker is processing.
    WORK_DIR: optionalTextSchema.transform(
        (workDirectory) => workDirectory ?? DEFAULT_WORK_DIRECTORY,
    ),
    // "disk" keeps files under STORAGE_DIR; "r2" keeps them in a Cloudflare R2 bucket.
    STORAGE_DRIVER: z.enum(STORAGE_DRIVERS).default("disk"),
    R2_ACCOUNT_ID: optionalTextSchema.pipe(z.string().regex(R2_ACCOUNT_ID_PATTERN).optional()),
    R2_ACCESS_KEY_ID: optionalTextSchema,
    R2_SECRET_ACCESS_KEY: optionalTextSchema,
    R2_BUCKET: optionalTextSchema,
    BETTER_AUTH_URL: z.url().optional(),
    BETTER_AUTH_SECRET: z.string().optional(),
    /**
     * Header the reverse proxy sets to the client's address (for example "cf-connecting-ip" or
     * "x-real-ip"). Unset: the app is reached directly and the socket address is used, because any
     * forwarded header would come from the client itself.
     */
    TRUSTED_PROXY_IP_HEADER: optionalTextSchema.pipe(
        z.string().toLowerCase().regex(HEADER_NAME_PATTERN).optional(),
    ),
    // Both unset (development and tests only): sign-up and sign-in skip the Turnstile check.
    TURNSTILE_SITE_KEY: optionalTextSchema,
    TURNSTILE_SECRET_KEY: optionalTextSchema,
    WHISPER_URL: z.url(),
    WHISPER_MODEL: z.string().min(1),
    WHISPER_LANGUAGE: z.string().default(""),
    TRANSCRIPTION_CONCURRENCY: z.coerce.number().int().min(1).max(8).default(3),
    DEEPSEEK_API_KEY: z.string().default(""),
    DEEPSEEK_MODEL: z
        .string()
        .min(1)
        .transform(resolveDeepSeekModel)
        .default(DEFAULT_DEEPSEEK_MODEL),
    // Asaas sold the Editor Oculto subscription before Hubla; it still renews and cancels the
    // subscriptions opened there. The sandbox URL is the default so a test key never charges.
    ASAAS_API_URL: z.url().default("https://api-sandbox.asaas.com"),
    ASAAS_API_KEY: optionalTextSchema,
    // The token Asaas sends back in the asaas-access-token header (32 to 255 characters).
    ASAAS_WEBHOOK_TOKEN: optionalTextSchema.pipe(z.string().min(32).max(255).optional()),
    HUBLA_WEBHOOK_TOKEN: optionalTextSchema.pipe(z.string().max(512).optional()),
    HUBLA_PRODUCT_ID: optionalTextSchema.pipe(z.string().max(255).optional()),
    // The monthly subscription sold through Hubla; its webhook uses the same token.
    HUBLA_SUBSCRIPTION_PRODUCT_ID: optionalTextSchema.pipe(z.string().max(255).optional()),
    // "true" opens the editor to every account in production while Hubla is unset; without it,
    // production refuses to serve the editor with no way to check purchases.
    EDITOR_OPEN_WITHOUT_HUBLA: optionalTextSchema.pipe(z.stringbool().optional()),
    EDITOR_TRIAL_EMAILS: editorTrialEmailsSchema,
    EDITOR_TRIAL_EXPIRES_AT: optionalTextSchema.pipe(
        z.iso.datetime({ offset: true }).transform(Date.parse).pipe(z.number()).optional(),
    ),
    // Unset: auth emails fail and stay queued for retries, so sign-up cannot finish. Only the
    // worker sends email; the web server queues it.
    RESEND_API_KEY: optionalTextSchema,
    EMAIL_FROM: z.string().trim().min(1).default("Nelcota <nao-responda@tela.nelcota.com>"),
    // Soft limit per user: the usage screen warns as it fills, nothing is blocked.
    STORAGE_QUOTA_GIGABYTES: z.coerce
        .number()
        .min(1 / BYTES_PER_GIBIBYTE)
        .max(Number.MAX_SAFE_INTEGER / BYTES_PER_GIBIBYTE)
        .default(20),
    // Videos per worker, from different users. They share encoding and transcription capacity.
    WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(8).default(2),
    FFMPEG_CPU_BUDGET: optionalTextSchema.pipe(
        z.coerce.number<string>().int().positive().optional(),
    ),
    CLIP_RENDER_CONCURRENCY: optionalTextSchema.pipe(
        z.coerce.number<string>().int().min(1).max(8).optional(),
    ),
    CLIP_RENDER_THREADS: optionalTextSchema.pipe(
        z.coerce.number<string>().int().min(1).max(8).optional(),
    ),
    CLIP_RENDER_MAX_FPS: optionalTextSchema.pipe(z.literal("30").optional()),
    // A Netscape cookies.txt of a dedicated YouTube account, in base64. YouTube asks datacenter
    // addresses to sign in, so production downloads fail without it. Unset: no cookies are sent.
    YOUTUBE_COOKIES_BASE64: optionalTextSchema.pipe(z.base64().optional()),
});

type BaseEnvironment = z.infer<typeof baseEnvironmentSchema>;

/**
 * Cookies and redirects are built from this URL, so production must name its real https origin.
 * Only the web server builds them; the worker never gets this variable.
 */
function checkAuthUrl(environment: BaseEnvironment, context: z.RefinementCtx): void {
    const authUrl = environment.BETTER_AUTH_URL;

    if (environment.NODE_ENV !== PRODUCTION || environment.PROCESS_ROLE !== WEB_ROLE) {
        return;
    }

    if (authUrl === undefined || new URL(authUrl).protocol !== SECURE_PROTOCOL) {
        context.addIssue({
            code: "custom",
            path: ["BETTER_AUTH_URL"],
            message: "Must be an https URL in production",
        });
    }
}

/**
 * Production sits behind Cloudflare and Traefik. Without the header, every visitor would share
 * the proxy's address and one sign-in rate limit.
 */
function checkTrustedProxyHeader(environment: BaseEnvironment, context: z.RefinementCtx): void {
    if (environment.NODE_ENV !== PRODUCTION || environment.PROCESS_ROLE !== WEB_ROLE) {
        return;
    }

    if (environment.TRUSTED_PROXY_IP_HEADER === undefined) {
        context.addIssue({
            code: "custom",
            path: ["TRUSTED_PROXY_IP_HEADER"],
            message: "Required for the web server in production",
        });
    }
}

const TURNSTILE_VARIABLE_NAMES = ["TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"] as const;

/**
 * One key without the other would either break sign-up or skip the check silently. Production
 * requires both only where the captcha is built (buildCaptchaPlugins), since the worker parses
 * this schema too and never holds the keys.
 */
function checkTurnstileKeys(environment: BaseEnvironment, context: z.RefinementCtx): void {
    const siteKey = environment.TURNSTILE_SITE_KEY;
    const secretKey = environment.TURNSTILE_SECRET_KEY;

    if ((siteKey === undefined) === (secretKey === undefined)) {
        return;
    }

    for (const variableName of TURNSTILE_VARIABLE_NAMES) {
        context.addIssue({
            code: "custom",
            path: [variableName],
            message: "Set both Turnstile keys or neither",
        });
    }
}

/** The R2 driver cannot start without every value it signs requests with. */
function checkR2Settings(environment: BaseEnvironment, context: z.RefinementCtx): void {
    if (environment.STORAGE_DRIVER !== "r2") {
        return;
    }

    for (const variableName of R2_VARIABLE_NAMES) {
        if (environment[variableName] === undefined) {
            context.addIssue({
                code: "custom",
                path: [variableName],
                message: "Required when STORAGE_DRIVER is r2",
            });
        }
    }
}

const environmentSchema = baseEnvironmentSchema.superRefine((environment, context) => {
    checkAuthUrl(environment, context);
    checkTrustedProxyHeader(environment, context);
    checkTurnstileKeys(environment, context);
    checkR2Settings(environment, context);

    if (
        (environment.HUBLA_PRODUCT_ID === undefined) !==
        (environment.HUBLA_WEBHOOK_TOKEN === undefined)
    ) {
        context.addIssue({
            code: "custom",
            path: ["HUBLA_PRODUCT_ID"],
            message: "Set both HUBLA_PRODUCT_ID and HUBLA_WEBHOOK_TOKEN or neither",
        });
    }

    if (
        environment.HUBLA_SUBSCRIPTION_PRODUCT_ID !== undefined &&
        environment.HUBLA_PRODUCT_ID === undefined
    ) {
        context.addIssue({
            code: "custom",
            path: ["HUBLA_SUBSCRIPTION_PRODUCT_ID"],
            message:
                "Set HUBLA_PRODUCT_ID and HUBLA_WEBHOOK_TOKEN with HUBLA_SUBSCRIPTION_PRODUCT_ID",
        });
    }

    if (
        (environment.EDITOR_TRIAL_EMAILS === undefined) !==
        (environment.EDITOR_TRIAL_EXPIRES_AT === undefined)
    ) {
        context.addIssue({
            code: "custom",
            path: ["EDITOR_TRIAL_EMAILS"],
            message: "Set both EDITOR_TRIAL_EMAILS and EDITOR_TRIAL_EXPIRES_AT or neither",
        });
    }
});

export type Environment = z.infer<typeof environmentSchema>;

export class InvalidEnvironmentError extends Error {
    constructor(variableNames: Array<string>) {
        super(
            `Invalid or missing environment variables: ${variableNames.join(", ")}. Run "bun run setup".`,
        );
        this.name = "InvalidEnvironmentError";
    }
}

let cachedEnvironment: Environment | null = null;

export function parseEnvironment(variables: Record<string, string | undefined>): Environment {
    const result = environmentSchema.safeParse(variables);

    if (result.success === false) {
        const variableNames = result.error.issues.map((issue) => issue.path.join("."));
        throw new InvalidEnvironmentError(variableNames);
    }

    return result.data;
}

export function getEnvironment(): Environment {
    if (cachedEnvironment !== null) {
        return cachedEnvironment;
    }

    cachedEnvironment = parseEnvironment(process.env);
    return cachedEnvironment;
}
