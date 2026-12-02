import { afterEach, describe, expect, it, vi } from "vitest";
import { createAsaasCheckout } from "#/modules/billing/server/asaas-client.server";

vi.mock("#/shared/server/env.server", () => ({
    getEnvironment: () => ({
        ASAAS_API_URL: "https://api-sandbox.asaas.com",
        ASAAS_API_KEY: "test-key",
    }),
}));

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("createAsaasCheckout", () => {
    it("builds the payer URL when Asaas only returns its checkout identifier", async () => {
        const fetchCheckout = vi.fn().mockResolvedValue(Response.json({ id: "checkout/test" }));
        vi.stubGlobal("fetch", fetchCheckout);
        const returnUrl = "https://app.example.com/formats";

        await expect(
            createAsaasCheckout({
                externalReference: "person",
                valueInReais: 49.9,
                itemName: "Monthly subscription",
                firstDueDate: "2026-12-02",
                successUrl: returnUrl,
                cancelUrl: returnUrl,
                minutesToExpire: 60,
            }),
        ).resolves.toEqual({
            id: "checkout/test",
            link: "https://sandbox.asaas.com/checkoutSession/show?id=checkout%2Ftest",
        });
        expect(fetchCheckout.mock.lastCall?.[1]?.body).toContain(`"expiredUrl":"${returnUrl}"`);
    });
});
