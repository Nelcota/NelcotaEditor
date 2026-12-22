import * as Effect from "effect/Effect";
import { attempt } from "#/shared/server/attempt.server";
import { logger } from "#/shared/server/logger.server";

type VideoStageName = "source" | "transcript" | "highlights" | "clips";

interface VideoStage {
    videoId: string;
    name: VideoStageName;
}

/**
 * Logs how long each pipeline step took, so a slow run shows which step (download, Whisper,
 * DeepSeek, ffmpeg) held it. Only finished steps are logged; failures are logged by the pipeline.
 */
export function measureVideoStage<Result>(
    stage: VideoStage,
    runStage: () => Promise<Result>,
): Effect.Effect<Result, unknown> {
    const { videoId, name } = stage;
    return Effect.gen(function* () {
        const startedAt = performance.now();
        const result = yield* attempt(runStage);
        const durationMs = Math.round(performance.now() - startedAt);

        logger.info({ videoId, stage: name, durationMs }, "Video stage finished");
        return result;
    });
}
