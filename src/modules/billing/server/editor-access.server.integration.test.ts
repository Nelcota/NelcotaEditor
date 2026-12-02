import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

const TRIAL = vi.hoisted(() => {
    const email = `trial-${crypto.randomUUID()}@example.com`;
    const expiresAt = "2027-01-15T21:00:00Z";
    process.env.HUBLA_PRODUCT_ID = "test-editor-product";
    process.env.HUBLA_WEBHOOK_TOKEN = "test-hubla-webhook-token";
    process.env.EDITOR_TRIAL_EMAILS = email.toUpperCase();
    process.env.EDITOR_TRIAL_EXPIRES_AT = expiresAt;
    return { email, expiresAt };
});

import { db } from "#/db/database.server";
import { user } from "#/modules/auth/auth.schema";
import { hasEditorAccess } from "#/modules/billing/server/editor-access.server";

afterEach(() => {
    vi.useRealTimers();
});

afterAll(async () => {
    await db.$client.end();
});

describe("Editor Oculto trial access", () => {
    it("admits only the verified trial account until the cutoff", async () => {
        const trialAccountId = randomUUID();
        const otherAccountId = randomUUID();
        await db.insert(user).values([
            { id: trialAccountId, email: TRIAL.email, name: "Ana Teste", emailVerified: false },
            {
                id: otherAccountId,
                email: `other-${otherAccountId}@example.com`,
                name: "João Teste",
                emailVerified: true,
            },
        ]);
        const cutoff = Date.parse(TRIAL.expiresAt);
        vi.useFakeTimers({ toFake: ["Date"], now: cutoff - 1 });

        expect(await hasEditorAccess(trialAccountId)).toBe(false);
        expect(await hasEditorAccess(otherAccountId)).toBe(false);

        await db.update(user).set({ emailVerified: true }).where(eq(user.id, trialAccountId));
        expect(await hasEditorAccess(trialAccountId)).toBe(true);

        vi.setSystemTime(cutoff);
        expect(await hasEditorAccess(trialAccountId)).toBe(false);
    });
});
