import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import type { GamifiedPlan } from "#/modules/viral-formats/model/gamified-plan";
import { buildYapOverlay } from "#/modules/viral-formats/model/yap-overlay";
import { toPresenterEmphasisEffects } from "#/modules/viral-formats/server/render-gamified.server";
import { renderPresenterOverlay } from "#/modules/viral-formats/server/render-presenter.server";
import type { PresenterRenderInput } from "#/modules/viral-formats/server/render-presenter.server";

interface YapRenderInput extends PresenterRenderInput {
    plan: GamifiedPlan;
    words: ReadonlyArray<TranscriptWord>;
}

export async function renderYap(input: YapRenderInput): Promise<string> {
    const { plan, words } = input;
    return await renderPresenterOverlay(
        input,
        buildYapOverlay(plan, words),
        toPresenterEmphasisEffects(plan),
    );
}
