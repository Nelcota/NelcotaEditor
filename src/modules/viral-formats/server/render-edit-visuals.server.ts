import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "#/db/database.server";
import { presenterPlanSchema } from "#/modules/viral-formats/model/presenter-plan";
import type { EditVisualAsset } from "#/modules/viral-formats/model/presenter-plan";
import { rankingPlanSchema } from "#/modules/viral-formats/model/ranking-plan";
import { rankingCards } from "#/modules/viral-formats/model/ranking-grid";
import type { CardPlacement } from "#/modules/viral-formats/model/ranking-grid";
import { editAssetFileInput } from "#/modules/viral-formats/server/edit-asset-file-input.server";
import {
    runFormatFfmpeg,
    toRenderSeconds,
    VIDEO_ENCODING,
} from "#/modules/viral-formats/server/render-presenter.server";
import { runParallelDownloads } from "#/modules/viral-formats/server/run-parallel-downloads.server";
import { editFormatAssets } from "#/modules/viral-formats/viral-formats.schema";
import type { Edit } from "#/modules/viral-formats/viral-formats.schema";
import { getFileStorage } from "#/shared/server/file-storage/get-file-storage.server";
import { localFileInput } from "#/shared/server/local-media-input.server";

const INSERT_WIDTH = 912;
const INSERT_HEIGHT = 540;
const INSERT_TOP = 96;
const CONTRAST_CARD = { x: 540, y: 1250, size: 192 };

const visualPlanSchema = z.object({ visualAssets: presenterPlanSchema.shape.visualAssets });

interface VisualRenderInput {
    outputPath: string;
    workDirectory: string;
    signal: AbortSignal;
}

function toVisualFilter(asset: EditVisualAsset | CardPlacement, index: number): string {
    const start = toRenderSeconds(asset.start);
    const end = toRenderSeconds(asset.end);
    let scale = `scale=${INSERT_WIDTH}:${INSERT_HEIGHT}:force_original_aspect_ratio=decrease:force_divisible_by=2`;
    let position = `x=(W-w)/2:y=${INSERT_TOP}`;
    if ("size" in asset) {
        const { size, x, y } = asset;
        scale = `scale=${size}:${size}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:white`;
        position = `x=${x}-w/2:y=${y}-h/2`;
    }

    const prepare = `[${index + 1}:v]${scale},setsar=1,setpts=PTS-STARTPTS+${start}/TB[asset${index}]`;
    const previous = `[base${index}]`;
    const overlay = `overlay=${position}:enable='gte(t,${start})*lt(t,${end})'`;

    return `${prepare};${previous}[asset${index}]${overlay}[base${index + 1}]`;
}

export async function loadVisualInputs(
    edit: Edit,
    references: ReadonlyArray<{ assetId: string }>,
    input: Pick<VisualRenderInput, "signal" | "workDirectory">,
): Promise<Map<string, Array<string>>> {
    const ids = [...new Set(references.map((entry) => entry.assetId))];
    const argumentsById = new Map<string, Array<string>>();
    if (ids.length === 0) {
        return argumentsById;
    }

    const rows = await db
        .select({
            id: editFormatAssets.id,
            storageKey: editFormatAssets.storageKey,
            kind: editFormatAssets.kind,
        })
        .from(editFormatAssets)
        .where(
            and(
                eq(editFormatAssets.userId, edit.userId),
                eq(editFormatAssets.format, edit.format),
                eq(editFormatAssets.status, "ready"),
                inArray(editFormatAssets.id, ids),
            ),
        );
    const byId = new Map(rows.map((row) => [row.id, row]));
    const storage = getFileStorage();
    const { workDirectory, signal } = input;
    const assets = ids.map((id) => {
        const asset = byId.get(id);

        if (asset === undefined || asset.kind === "audio") {
            throw new Error(`The visual edit asset ${id} is unavailable`);
        }

        return { id, storageKey: asset.storageKey, kind: asset.kind };
    });

    // Each asset's key ends in its own id, so the downloads never share a file name.
    await runParallelDownloads(assets, signal, async (asset, downloadSignal) => {
        const localPath = await storage.getLocalFile(asset.storageKey, workDirectory, {
            signal: downloadSignal,
        });
        argumentsById.set(asset.id, editAssetFileInput(localPath, asset.kind));
    });

    return argumentsById;
}

function getPlacements(edit: Edit): Array<EditVisualAsset | CardPlacement> {
    if (edit.format === "ranking") {
        const plan = rankingPlanSchema.parse(edit.plan);
        if (plan.style === "ranking" || plan.style === "ranking-v2") {
            return rankingCards(plan);
        }

        return plan.visualAssets ?? [];
    }

    const { visualAssets = [] } = visualPlanSchema.parse(edit.plan);
    if (edit.format === "this-or-that") {
        return visualAssets.map((asset) => ({ ...asset, ...CONTRAST_CARD }));
    }

    return visualAssets;
}

export async function renderEditVisuals(edit: Edit, input: VisualRenderInput): Promise<string> {
    const visualAssets = getPlacements(edit);
    const { outputPath, workDirectory } = input;

    if (visualAssets.length === 0) {
        return outputPath;
    }

    const argumentsById = await loadVisualInputs(edit, visualAssets, input);
    const visualInputs = visualAssets.flatMap(({ assetId }) => argumentsById.get(assetId) ?? []);
    const output = path.join(workDirectory, "output-with-assets.mp4");
    const filters = ["[0:v]setpts=PTS-STARTPTS[base0]", ...visualAssets.map(toVisualFilter)];

    await runFormatFfmpeg(
        [
            ...localFileInput(outputPath),
            ...visualInputs,
            "-filter_complex",
            filters.join(";"),
            "-map",
            `[base${visualAssets.length}]`,
            "-map",
            "0:a?",
            ...VIDEO_ENCODING,
            "-c:a",
            "copy",
            "-movflags",
            "+faststart",
            output,
        ],
        input,
    );

    return output;
}
