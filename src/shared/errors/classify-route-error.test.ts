import { describe, expect, it } from "vitest";
import {
    ADMIN_ONLY_MESSAGE,
    SESSION_EXPIRED_MESSAGE,
    classifyRouteError,
} from "#/shared/errors/classify-route-error";

describe("classifyRouteError", () => {
    // Server function errors reach the browser as a plain Error that keeps only its message.
    it("recognizes an expired session from a server function", () => {
        expect(classifyRouteError(new Error(SESSION_EXPIRED_MESSAGE))).toBe("session-expired");
    });

    it("recognizes a missing permission from a server function", () => {
        expect(classifyRouteError(new Error(ADMIN_ONLY_MESSAGE))).toBe("no-permission");
    });

    it("treats any other error as unexpected", () => {
        expect(classifyRouteError(new Error("relation does not exist"))).toBe("unexpected");
    });

    it("treats a thrown value that is not an Error as unexpected", () => {
        expect(classifyRouteError(SESSION_EXPIRED_MESSAGE)).toBe("unexpected");
    });
});
