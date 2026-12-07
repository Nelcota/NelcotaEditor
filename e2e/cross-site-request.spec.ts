import { expect, test } from "@playwright/test";

const HTTP_FORBIDDEN = 403;

test("refuses a cross-site request with the security headers set", async ({ request }) => {
    const response = await request.post("/health", {
        headers: { Origin: "https://attacker.example" },
    });

    const headers = response.headers();
    expect(response.status()).toBe(HTTP_FORBIDDEN);
    expect(headers["content-security-policy"]).toContain("frame-ancestors");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["cache-control"]).toContain("no-store");
});
