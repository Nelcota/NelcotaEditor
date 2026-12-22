import * as Effect from "effect/Effect";
import OpenAI, { APIError, APIUserAbortError } from "openai";
import { z } from "zod";
import { getEnvironment } from "#/shared/server/env.server";
import { HTTP_PAYMENT_REQUIRED, HTTP_UNAUTHORIZED } from "#/shared/server/http-response";
import { UserFacingError } from "#/shared/server/user-facing-error";
import { logger } from "#/shared/server/logger.server";

// DeepSeek speaks the OpenAI chat API, so the official SDK brings retries, timeouts and typed errors.
const DEEPSEEK_BASE_URL = "https://api.deepseek.com";
const REQUEST_TIMEOUT_MILLISECONDS = 180_000;
// The SDK retries a timeout like a dropped connection: two retries let one stuck request hold the
// only video slot for nine minutes. One still gets past a connection blip.
const MAX_RETRIES = 1;
const TEMPERATURE = 0.3;

// The customer cannot fix a missing key, an invalid key or an account without credit, and must
// not see the provider, the variable or the balance: those details go to the server log only.
const UNAVAILABLE_MESSAGE =
    "A IA que escolhe os cortes está fora do ar agora. Tente de novo mais tarde.";
const NO_ANSWER_MESSAGE =
    "A IA que escolhe os cortes não respondeu. Tente de novo em alguns minutos.";
export const BROKEN_ANSWER_MESSAGE =
    "A IA que escolhe os cortes deu uma resposta com defeito. Tente de novo.";

// The SDK types the answer but does not check it at runtime.
const chatResponseSchema = z.object({
    choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1),
});

export interface ChatPrompt {
    system: string;
    user: string;
}

class DeepSeekConfigurationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "DeepSeekConfigurationError";
    }
}

function readApiKey(): string {
    const environment = getEnvironment();
    const apiKey = environment.DEEPSEEK_API_KEY.trim();

    if (apiKey.length === 0) {
        const cause = new DeepSeekConfigurationError(
            "DEEPSEEK_API_KEY is empty; set it in .env and restart the worker",
        );
        throw new UserFacingError(UNAVAILABLE_MESSAGE, { cause });
    }

    return apiKey;
}

// One client per process, so every request reuses the same connection pool. Built on first use,
// not at import, so a missing key fails the request that needs it instead of the whole worker.
let cachedClient: OpenAI | null = null;

function getDeepSeekClient(): OpenAI {
    if (cachedClient !== null) {
        return cachedClient;
    }

    cachedClient = new OpenAI({
        apiKey: readApiKey(),
        baseURL: DEEPSEEK_BASE_URL,
        timeout: REQUEST_TIMEOUT_MILLISECONDS,
        maxRetries: MAX_RETRIES,
    });
    return cachedClient;
}

/** Turns SDK errors into messages the customer can act on; cancellation passes through untouched. */
export function toUserFacingError(error: unknown): unknown {
    if (error instanceof APIUserAbortError || error instanceof APIError === false) {
        return error;
    }

    if (error.status === HTTP_UNAUTHORIZED || error.status === HTTP_PAYMENT_REQUIRED) {
        return new UserFacingError(UNAVAILABLE_MESSAGE, { cause: error });
    }

    return new UserFacingError(NO_ANSWER_MESSAGE, { cause: error });
}

function parseJsonContent(content: string | null): Effect.Effect<unknown, UserFacingError> {
    if (content === null || content.trim().length === 0) {
        return Effect.fail(
            new UserFacingError(BROKEN_ANSWER_MESSAGE, {
                cause: new Error("DeepSeek answered with empty content"),
            }),
        );
    }

    return Effect.try({
        try: (): unknown => JSON.parse(content),
        catch: (cause) => new UserFacingError(BROKEN_ANSWER_MESSAGE, { cause }),
    });
}

function logCompletion(
    completion: OpenAI.Chat.Completions.ChatCompletion,
    startedAt: number,
): void {
    const usage = completion.usage;
    const durationMs = Math.round(performance.now() - startedAt);

    logger.info(
        {
            durationMs,
            promptTokens: usage?.prompt_tokens ?? null,
            completionTokens: usage?.completion_tokens ?? null,
        },
        "DeepSeek answered",
    );
}

function createCompletion(
    prompt: ChatPrompt,
    signal: AbortSignal,
): Effect.Effect<OpenAI.Chat.Completions.ChatCompletion, unknown> {
    const environment = getEnvironment();
    const client = getDeepSeekClient();
    const startedAt = performance.now();

    return Effect.tryPromise({
        try: () =>
            client.chat.completions.create(
                {
                    model: environment.DEEPSEEK_MODEL,
                    reasoning_effort: "none",
                    temperature: TEMPERATURE,
                    response_format: { type: "json_object" },
                    messages: [
                        { role: "system", content: prompt.system },
                        { role: "user", content: prompt.user },
                    ],
                },
                { signal },
            ),
        catch: toUserFacingError,
    }).pipe(Effect.tap((completion) => Effect.sync(() => logCompletion(completion, startedAt))));
}

/** Asks DeepSeek for a JSON answer and returns it decoded, for the caller to validate with Zod. */
export async function requestJsonCompletion(
    prompt: ChatPrompt,
    signal: AbortSignal,
): Promise<unknown> {
    return Effect.runPromise(Effect.flatMap(createCompletion(prompt, signal), decodeCompletion));
}

function decodeCompletion(completion: unknown): Effect.Effect<unknown, UserFacingError> {
    const result = chatResponseSchema.safeParse(completion);

    if (result.success === false) {
        return Effect.fail(new UserFacingError(BROKEN_ANSWER_MESSAGE, { cause: result.error }));
    }

    const firstChoice = result.data.choices[0];

    if (firstChoice === undefined) {
        return Effect.fail(
            new UserFacingError(BROKEN_ANSWER_MESSAGE, {
                cause: new Error("DeepSeek answered with no choices"),
            }),
        );
    }

    return parseJsonContent(firstChoice.message.content);
}
