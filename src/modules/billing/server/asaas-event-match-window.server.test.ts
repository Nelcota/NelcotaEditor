import { describe, expect, it } from "vitest";
import { canAsaasEventStillMatch } from "#/modules/billing/server/asaas-event-match-window.server";

// 2099-01-10 12:00:00 in Brazil time.
const DELIVERED_AT = new Date("2099-01-10T15:00:00Z");

describe("canAsaasEventStillMatch", () => {
    it("drops a payment that carries no reference to this app", () => {
        const event = {
            id: "evt_1",
            event: "PAYMENT_CONFIRMED",
            dateCreated: "2099-01-10 12:00:00",
            payment: { subscription: "sub_1", dueDate: "2099-01-10" },
        };

        expect(canAsaasEventStillMatch(event, DELIVERED_AT)).toBe(false);
    });

    it("drops a subscription event with an empty reference", () => {
        const event = {
            id: "evt_1",
            event: "SUBSCRIPTION_CREATED",
            dateCreated: "2099-01-10 12:00:00",
            subscription: { id: "sub_1", externalReference: "", checkoutSession: null },
        };

        expect(canAsaasEventStillMatch(event, DELIVERED_AT)).toBe(false);
    });

    it("waits for a recent event with the account reference", () => {
        const event = {
            id: "evt_1",
            event: "SUBSCRIPTION_CREATED",
            dateCreated: "2099-01-10 11:30:00",
            subscription: { id: "sub_1", externalReference: "user-1" },
        };

        expect(canAsaasEventStillMatch(event, DELIVERED_AT)).toBe(true);
    });

    it("drops a checkout event older than an hour", () => {
        const event = {
            id: "evt_1",
            event: "CHECKOUT_PAID",
            dateCreated: "2099-01-10 10:59:59",
            checkout: { id: "chk_1" },
        };

        expect(canAsaasEventStillMatch(event, DELIVERED_AT)).toBe(false);
    });

    it("waits for a checkout event exactly an hour old", () => {
        const event = {
            id: "evt_1",
            event: "CHECKOUT_PAID",
            dateCreated: "2099-01-10 11:00:00",
            checkout: { id: "chk_1" },
        };

        expect(canAsaasEventStillMatch(event, DELIVERED_AT)).toBe(true);
    });

    it("waits for an event whose date it cannot read", () => {
        const event = {
            id: "evt_1",
            event: "CHECKOUT_PAID",
            dateCreated: "10/01/2099",
            checkout: { id: "chk_1" },
        };

        expect(canAsaasEventStillMatch(event, DELIVERED_AT)).toBe(true);
    });

    it("waits for an event that has no date", () => {
        const event = { id: "evt_1", event: "CHECKOUT_PAID", checkout: { id: "chk_1" } };

        expect(canAsaasEventStillMatch(event, DELIVERED_AT)).toBe(true);
    });
});
