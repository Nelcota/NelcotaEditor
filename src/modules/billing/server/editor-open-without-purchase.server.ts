import { InvalidEnvironmentError } from "#/shared/server/env.server";
import type { Environment } from "#/shared/server/env.server";

const PRODUCTION = "production";

/**
 * Without Hubla no purchase can be checked, so every account gets the editor. Development and
 * tests run that way; production only with EDITOR_OPEN_WITHOUT_HUBLA, so a deploy that lost the
 * Hubla variables fails instead of giving the paid editor away.
 *
 * @throws {InvalidEnvironmentError} In production without Hubla and without the opt-out.
 */
export function isEditorOpenWithoutPurchase(environment: Environment): boolean {
    if (environment.HUBLA_PRODUCT_ID !== undefined) {
        return false;
    }

    if (environment.NODE_ENV !== PRODUCTION || environment.EDITOR_OPEN_WITHOUT_HUBLA === true) {
        return true;
    }

    throw new InvalidEnvironmentError(["HUBLA_PRODUCT_ID", "HUBLA_WEBHOOK_TOKEN"]);
}
