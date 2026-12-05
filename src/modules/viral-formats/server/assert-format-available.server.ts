import { hasSubscriberAccess } from "#/modules/billing/server/subscription-queries.server";
import { InvalidEditPlanError } from "#/modules/viral-formats/model/edit-errors";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import type { ViralFormatId } from "#/modules/viral-formats/model/viral-formats";

/** Hacking left the gallery; its batches made before that can still be edited and rendered. */
const RETIRED_FORMAT_IDS: ReadonlySet<ViralFormatId> = new Set(["hacking"]);

/** Subscriber formats edit only for someone whose paid days have not run out. */
export async function isFormatAvailable(userId: string, formatId: ViralFormatId): Promise<boolean> {
    if (RETIRED_FORMAT_IDS.has(formatId) === true) {
        return true;
    }

    const format = VIRAL_FORMATS.find((candidate) => candidate.id === formatId);

    if (format === undefined) {
        throw new Error(`Unknown viral format: ${formatId}`);
    }

    if (format.access === "free") {
        return true;
    }

    return await hasSubscriberAccess(userId);
}

export async function assertFormatAvailable(
    userId: string,
    formatId: ViralFormatId,
): Promise<void> {
    if ((await isFormatAvailable(userId, formatId)) === true) {
        return;
    }

    const format = VIRAL_FORMATS.find((candidate) => candidate.id === formatId);
    const formatName = format?.name ?? formatId;

    throw new InvalidEditPlanError(
        `${formatName} is for Editor Oculto subscribers. Tell the person they can subscribe on the Formatos Virais page.`,
    );
}
