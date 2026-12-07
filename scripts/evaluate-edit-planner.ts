import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import OpenAI from "openai";
import { z } from "zod";
import { transcriptWordsSchema } from "#/modules/transcription/model/transcript-word";
import { plannableFormatSchema } from "#/modules/viral-formats/model/edit-plan-guides";
import type { PlannableFormat } from "#/modules/viral-formats/model/edit-plan-guides";
import {
    buildEditPlanPrompt,
    findPlanRejection,
} from "#/modules/viral-formats/model/edit-plan-prompt";

// Measures whether DeepSeek writes plans the renderer accepts, and how they compare with the plans
// people's Claude wrote, before the server plans edits itself. Every call is billed, so the run
// stops once the estimated spend reaches --max-dollars.
//   bun scripts/evaluate-edit-planner.ts --samples samples.json --out eval-out \
//       --input-price 0.28 --output-price 0.42 --max-dollars 3
// Prices are USD per million tokens; take them from DeepSeek's pricing page on the day you run it.
// samples.json and eval-out/ hold production transcripts; .gitignore keeps them out of git.

const DEEPSEEK_BASE_URL = "https://api.deepseek.com";
const REQUEST_TIMEOUT_MILLISECONDS = 180_000;
const MAX_ATTEMPTS = 2;
const TOKENS_PER_MILLION = 1_000_000;
/** DeepSeek's documented max_tokens ceiling for deepseek-flash and deepseek-v4-pro (384K). */
const MAX_OUTPUT_TOKENS = 393_216;
const TRUNCATED_FINISH_REASON = "length";
const TRUNCATED_REJECTION = "The answer was cut off at the output token limit.";
const COUNTED_LISTS = ["comparisons", "highlights", "items", "keywords"] as const;

const argumentsSchema = z.object({
    samples: z.string().trim().min(1),
    out: z.string().trim().min(1),
    inputPrice: z.coerce.number().positive(),
    outputPrice: z.coerce.number().positive(),
    maxDollars: z.coerce.number().positive(),
});

const environmentSchema = z.object({
    DEEPSEEK_API_KEY: z.string().trim().min(1),
    DEEPSEEK_MODEL: z.string().trim().min(1),
});

const sampleSchema = z.object({
    format: plannableFormatSchema,
    durationSeconds: z.number().positive(),
    words: transcriptWordsSchema,
    adjustments: z.array(z.string()),
    referencePlan: z.unknown(),
});

/** The parts of any format's plan the report compares; each format adds its own lists. */
const planShapeSchema = z
    .object({
        takes: z.array(z.object({ start: z.number(), end: z.number() })),
        comparisons: z.array(z.unknown()).optional(),
        highlights: z.array(z.unknown()).optional(),
        items: z.array(z.unknown()).optional(),
        keywords: z.array(z.unknown()).optional(),
    })
    .loose();

type Arguments = z.infer<typeof argumentsSchema>;
type Sample = z.infer<typeof sampleSchema>;

interface PlanSummary {
    takeCount: number;
    editedSeconds: number;
    listCounts: Record<string, number>;
}

interface SampleResult {
    sampleIndex: number;
    format: PlannableFormat;
    isValid: boolean;
    attempts: number;
    rejection: string | null;
    /** DeepSeek's finish_reason for the last answer; "length" means it was cut off. */
    finishReason: string | null;
    isTruncated: boolean;
    costDollars: number;
    generated: PlanSummary | null;
    reference: PlanSummary | null;
    generatedPlan: unknown;
}

interface Attempt {
    content: string;
    costDollars: number;
    finishReason: string | null;
}

class EvaluationSetupError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "EvaluationSetupError";
    }
}

function readArguments(): Arguments {
    const { values } = parseArgs({
        options: {
            samples: { type: "string" },
            out: { type: "string" },
            "input-price": { type: "string" },
            "output-price": { type: "string" },
            "max-dollars": { type: "string" },
        },
    });
    const result = argumentsSchema.safeParse({
        samples: values.samples,
        out: values.out,
        inputPrice: values["input-price"],
        outputPrice: values["output-price"],
        maxDollars: values["max-dollars"],
    });

    if (result.success === false) {
        throw new EvaluationSetupError(
            "Usage: bun scripts/evaluate-edit-planner.ts --samples <file> --out <dir> --input-price <usd> --output-price <usd> --max-dollars <usd>",
        );
    }

    return result.data;
}

async function readSamples(samplesPath: string): Promise<Array<Sample>> {
    const content: unknown = JSON.parse(await readFile(samplesPath, "utf8"));
    const result = z.array(sampleSchema).safeParse(content);

    if (result.success === false) {
        throw new EvaluationSetupError(`Samples file is not valid: ${result.error.message}`);
    }

    return result.data;
}

function summarizePlan(plan: unknown): PlanSummary | null {
    const result = planShapeSchema.safeParse(plan);

    if (result.success === false) {
        return null;
    }

    const shape = result.data;
    const listCounts: Record<string, number> = {};

    for (const listName of COUNTED_LISTS) {
        const list = shape[listName];

        if (list !== undefined) {
            listCounts[listName] = list.length;
        }
    }

    const editedSeconds = shape.takes.reduce((total, take) => total + take.end - take.start, 0);
    return { takeCount: shape.takes.length, editedSeconds, listCounts };
}

/** The plan as JSON for the report, or the raw answer when it is not JSON at all. */
function readGeneratedPlan(content: string): unknown {
    try {
        const plan: unknown = JSON.parse(content);
        return plan;
    } catch {
        return content;
    }
}

async function requestPlan(
    client: OpenAI,
    messages: Array<OpenAI.Chat.Completions.ChatCompletionMessageParam>,
    run: { model: string; arguments: Arguments },
): Promise<Attempt> {
    const completion = await client.chat.completions.create({
        model: run.model,
        response_format: { type: "json_object" },
        // DeepSeek documents max_tokens, not the max_completion_tokens that replaced it at OpenAI.
        max_tokens: MAX_OUTPUT_TOKENS,
        messages,
    });
    const choice = completion.choices[0];
    const usage = completion.usage;
    const inputTokens = usage?.prompt_tokens ?? 0;
    const outputTokens = usage?.completion_tokens ?? 0;
    const costDollars =
        (inputTokens * run.arguments.inputPrice + outputTokens * run.arguments.outputPrice) /
        TOKENS_PER_MILLION;

    return {
        content: choice?.message.content ?? "",
        costDollars,
        finishReason: choice?.finish_reason ?? null,
    };
}

async function evaluateSample(
    client: OpenAI,
    sample: Sample,
    run: { model: string; arguments: Arguments; sampleIndex: number },
): Promise<SampleResult> {
    const prompt = buildEditPlanPrompt(sample);
    const messages: Array<OpenAI.Chat.Completions.ChatCompletionMessageParam> = [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
    ];
    let costDollars = 0;
    let attempts = 0;
    let rejection: string | null = "No attempt was made.";
    let content = "";
    let finishReason: string | null = null;

    while (attempts < MAX_ATTEMPTS && rejection !== null) {
        const attempt = await requestPlan(client, messages, run);
        attempts += 1;
        costDollars += attempt.costDollars;
        content = attempt.content;
        finishReason = attempt.finishReason;
        rejection = findPlanRejection(sample, content);

        if (rejection === null) {
            break;
        }

        // A cut-off answer cannot be corrected: the retry would hit the same limit.
        if (finishReason === TRUNCATED_FINISH_REASON) {
            rejection = TRUNCATED_REJECTION;
            break;
        }

        messages.push(
            { role: "assistant", content },
            {
                role: "user",
                content: `The plan was refused: ${rejection}\nAnswer with the corrected JSON object.`,
            },
        );
    }

    const generatedPlan = readGeneratedPlan(content);
    return {
        sampleIndex: run.sampleIndex,
        format: sample.format,
        isValid: rejection === null,
        attempts,
        rejection,
        finishReason,
        isTruncated: finishReason === TRUNCATED_FINISH_REASON,
        costDollars,
        generated: summarizePlan(generatedPlan),
        reference: summarizePlan(sample.referencePlan),
        generatedPlan,
    };
}

function printSummary(results: ReadonlyArray<SampleResult>): void {
    const spent = results.reduce((total, result) => total + result.costDollars, 0);
    const validCount = results.filter((result) => result.isValid).length;

    console.table(
        results.map((result) => ({
            sample: result.sampleIndex,
            format: result.format,
            valid: result.isValid,
            attempts: result.attempts,
            "edited s": result.generated?.editedSeconds.toFixed(1) ?? "-",
            "reference s": result.reference?.editedSeconds.toFixed(1) ?? "-",
            "cost $": result.costDollars.toFixed(4),
        })),
    );
    console.info(`${validCount} of ${results.length} plans accepted, $${spent.toFixed(4)} spent.`);
}

async function writeReport(
    outputDirectory: string,
    report: { model: string; results: ReadonlyArray<SampleResult> },
): Promise<void> {
    await mkdir(outputDirectory, { recursive: true });
    await writeFile(path.join(outputDirectory, "report.json"), JSON.stringify(report, null, 4));
}

async function evaluate(): Promise<void> {
    const runArguments = readArguments();
    const environment = environmentSchema.safeParse(process.env);

    if (environment.success === false) {
        throw new EvaluationSetupError("Set DEEPSEEK_API_KEY and DEEPSEEK_MODEL in .env.");
    }

    const samples = await readSamples(runArguments.samples);
    const client = new OpenAI({
        apiKey: environment.data.DEEPSEEK_API_KEY,
        baseURL: DEEPSEEK_BASE_URL,
        timeout: REQUEST_TIMEOUT_MILLISECONDS,
    });
    const results: Array<SampleResult> = [];
    let spent = 0;

    // One at a time, so the spend is checked before every call.
    for (const [sampleIndex, sample] of samples.entries()) {
        if (spent >= runArguments.maxDollars) {
            console.info(`Stopped at sample ${sampleIndex}: the spend cap was reached.`);
            break;
        }

        const run = {
            model: environment.data.DEEPSEEK_MODEL,
            arguments: runArguments,
            sampleIndex,
        };
        const result = await evaluateSample(client, sample, run);
        spent += result.costDollars;
        results.push(result);
    }

    await writeReport(runArguments.out, { model: environment.data.DEEPSEEK_MODEL, results });
    printSummary(results);
}

await evaluate();
