import { describe, expect, it } from "vitest";
import { InvalidEnvironmentError, parseEnvironment } from "#/shared/server/env.server";

const BASE_VARIABLES = {
    DATABASE_URL: "postgres://test:test@127.0.0.1:1/test",
    STORAGE_DIR: "test-storage",
    WHISPER_URL: "http://127.0.0.1:1",
    WHISPER_MODEL: "test-model",
    BETTER_AUTH_URL: "https://cortes.example.com",
};

const TURNSTILE_KEYS = {
    TURNSTILE_SITE_KEY: "site-key",
    TURNSTILE_SECRET_KEY: "secret-key",
};

describe("parseEnvironment", () => {
    // The worker parses this schema in production and never holds the keys; auth requires them.
    it("accepts production without the Turnstile keys", () => {
        const variables = { ...BASE_VARIABLES, NODE_ENV: "production" };

        const environment = parseEnvironment(variables);

        expect(environment.TURNSTILE_SECRET_KEY).toBeUndefined();
    });

    it("accepts production with both Turnstile keys", () => {
        const variables = { ...BASE_VARIABLES, ...TURNSTILE_KEYS, NODE_ENV: "production" };

        const environment = parseEnvironment(variables);

        expect(environment.TURNSTILE_SECRET_KEY).toBe("secret-key");
    });

    it("accepts development without the Turnstile keys", () => {
        const environment = parseEnvironment(BASE_VARIABLES);

        expect(environment.TURNSTILE_SITE_KEY).toBeUndefined();
    });

    it.each([undefined, "deepseek-chat", "deepseek-flash"])(
        "uses DeepSeek Flash when the model is %s",
        (model) => {
            const environment = parseEnvironment({ ...BASE_VARIABLES, DEEPSEEK_MODEL: model });

            expect(environment.DEEPSEEK_MODEL).toBe("deepseek-flash");
        },
    );

    it("keeps an explicit DeepSeek model override", () => {
        const environment = parseEnvironment({
            ...BASE_VARIABLES,
            DEEPSEEK_MODEL: "deepseek-v4-pro",
        });

        expect(environment.DEEPSEEK_MODEL).toBe("deepseek-v4-pro");
    });

    it("keeps the source frame rate by default and accepts the 30 fps cap", () => {
        expect(parseEnvironment(BASE_VARIABLES).CLIP_RENDER_MAX_FPS).toBeUndefined();
        expect(
            parseEnvironment({ ...BASE_VARIABLES, CLIP_RENDER_MAX_FPS: "30" }).CLIP_RENDER_MAX_FPS,
        ).toBe("30");
        expect(() => parseEnvironment({ ...BASE_VARIABLES, CLIP_RENDER_MAX_FPS: "60" })).toThrow(
            /CLIP_RENDER_MAX_FPS/,
        );
    });

    it("rejects quotas that cannot be represented as a positive safe byte count", () => {
        for (const quota of ["1e308", "1e-10"]) {
            expect(() =>
                parseEnvironment({ ...BASE_VARIABLES, STORAGE_QUOTA_GIGABYTES: quota }),
            ).toThrow("STORAGE_QUOTA_GIGABYTES");
        }
    });

    it("rejects only one Turnstile key", () => {
        const variables = { ...BASE_VARIABLES, TURNSTILE_SITE_KEY: "site-key" };

        expect(() => parseEnvironment(variables)).toThrow(InvalidEnvironmentError);
        expect(() => parseEnvironment(variables)).toThrow(/TURNSTILE_SECRET_KEY/);
    });

    it("normalizes trial emails and resolves the cutoff to an instant", () => {
        const environment = parseEnvironment({
            ...BASE_VARIABLES,
            EDITOR_TRIAL_EMAILS: " ANA@example.com, joao@example.com ",
            EDITOR_TRIAL_EXPIRES_AT: "2027-01-15T18:00:00-03:00",
        });

        expect(environment.EDITOR_TRIAL_EMAILS).toEqual(["ana@example.com", "joao@example.com"]);
        expect(environment.EDITOR_TRIAL_EXPIRES_AT).toBe(Date.parse("2027-01-15T21:00:00Z"));
    });

    it.each([
        { EDITOR_TRIAL_EMAILS: "ana@example.com" },
        { EDITOR_TRIAL_EXPIRES_AT: "2027-01-15T21:00:00Z" },
        { EDITOR_TRIAL_EMAILS: "ana@example.com", EDITOR_TRIAL_EXPIRES_AT: "2027-01-15T18:00:00" },
        { EDITOR_TRIAL_EMAILS: "invalid", EDITOR_TRIAL_EXPIRES_AT: "2027-01-15T21:00:00Z" },
    ])("rejects an incomplete or malformed trial configuration", (trialVariables) => {
        expect(() => parseEnvironment({ ...BASE_VARIABLES, ...trialVariables })).toThrow(
            /EDITOR_TRIAL_/,
        );
    });
});
