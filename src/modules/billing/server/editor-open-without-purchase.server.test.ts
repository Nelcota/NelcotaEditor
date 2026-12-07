import { describe, expect, it } from "vitest";
import { isEditorOpenWithoutPurchase } from "#/modules/billing/server/editor-open-without-purchase.server";
import { InvalidEnvironmentError, parseEnvironment } from "#/shared/server/env.server";

const BASE_VARIABLES = {
    DATABASE_URL: "postgres://test:test@127.0.0.1:1/test",
    STORAGE_DIR: "test-storage",
    WHISPER_URL: "http://127.0.0.1:1",
    WHISPER_MODEL: "test-model",
    BETTER_AUTH_URL: "https://cortes.example.com",
    TRUSTED_PROXY_IP_HEADER: "cf-connecting-ip",
};

const HUBLA_VARIABLES = {
    HUBLA_PRODUCT_ID: "editor-product",
    HUBLA_WEBHOOK_TOKEN: "hubla-token",
};

describe("isEditorOpenWithoutPurchase", () => {
    it("refuses production without Hubla", () => {
        const environment = parseEnvironment({ ...BASE_VARIABLES, NODE_ENV: "production" });

        expect(() => isEditorOpenWithoutPurchase(environment)).toThrow(InvalidEnvironmentError);
    });

    it("opens the editor in production without Hubla when the opt-out is set", () => {
        const environment = parseEnvironment({
            ...BASE_VARIABLES,
            NODE_ENV: "production",
            EDITOR_OPEN_WITHOUT_HUBLA: "true",
        });

        expect(isEditorOpenWithoutPurchase(environment)).toBe(true);
    });

    it("refuses production when the opt-out is false", () => {
        const environment = parseEnvironment({
            ...BASE_VARIABLES,
            NODE_ENV: "production",
            EDITOR_OPEN_WITHOUT_HUBLA: "false",
        });

        expect(() => isEditorOpenWithoutPurchase(environment)).toThrow(InvalidEnvironmentError);
    });

    it("checks purchases in production with Hubla", () => {
        const environment = parseEnvironment({
            ...BASE_VARIABLES,
            ...HUBLA_VARIABLES,
            NODE_ENV: "production",
        });

        expect(isEditorOpenWithoutPurchase(environment)).toBe(false);
    });

    it("opens the editor in development without Hubla", () => {
        const environment = parseEnvironment(BASE_VARIABLES);

        expect(isEditorOpenWithoutPurchase(environment)).toBe(true);
    });
});
