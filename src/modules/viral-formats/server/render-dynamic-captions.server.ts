import type { TranscriptWord } from "#/modules/transcription/model/transcript-word";
import { FRAME_HEIGHT, FRAME_WIDTH } from "#/modules/viral-formats/model/ass-overlay";
import {
    CAPTION_STRIP_HEIGHT,
    buildDynamicCaptionsOverlay,
} from "#/modules/viral-formats/model/dynamic-captions-overlay";
import type { DynamicCaptionsPlan } from "#/modules/viral-formats/model/dynamic-captions-plan";
import { renderPresenterOverlay } from "#/modules/viral-formats/server/render-presenter.server";
import type { PresenterRenderInput } from "#/modules/viral-formats/server/render-presenter.server";

const TAKE_ZOOMS = [1, 1.12, 1.2, 1.12];
const CROP_VERTICAL_ANCHOR = 0.42;
const AUDIO_TAIL_SECONDS = 0.1;

interface DynamicCaptionsRenderInput extends PresenterRenderInput {
    plan: DynamicCaptionsPlan;
    words: ReadonlyArray<TranscriptWord>;
}

function buildTakeCrop(index: number): string {
    const zoom = TAKE_ZOOMS[index % TAKE_ZOOMS.length] ?? 1;
    const width = `trunc(min(iw,ih*${FRAME_WIDTH}/${CAPTION_STRIP_HEIGHT})/${zoom}/2)*2`;
    const height = `trunc(min(ih,iw*${CAPTION_STRIP_HEIGHT}/${FRAME_WIDTH})/${zoom}/2)*2`;

    return `crop=w='${width}':h='${height}':y='(ih-oh)*${CROP_VERTICAL_ANCHOR}',scale=${FRAME_WIDTH}:${CAPTION_STRIP_HEIGHT},setsar=1`;
}

export async function renderDynamicCaptions(input: DynamicCaptionsRenderInput): Promise<string> {
    const { plan, words } = input;
    return await renderPresenterOverlay(input, buildDynamicCaptionsOverlay(plan, words), {
        takeVideoFilter: buildTakeCrop,
        frameFilter: `pad=${FRAME_WIDTH}:${FRAME_HEIGHT}:0:(oh-ih)/2:black`,
        audioTailSeconds: AUDIO_TAIL_SECONDS,
    });
}
