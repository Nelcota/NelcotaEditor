import { describe, expect, it } from "vitest";
import { forgotPasswordSchema, signInSchema, signUpSchema } from "#/modules/auth/model/auth-forms";

const INVALID_EMAIL_MESSAGE = "Digite um email válido.";

describe("auth form emails", () => {
    it("accepts an email typed with spaces and capitals as the trimmed, lowercase address", () => {
        const result = signInSchema.safeParse({ email: "  Ana@Example.COM ", password: "senha" });

        expect(result.success && result.data.email).toBe("ana@example.com");
    });

    it("normalizes the email on sign-up", () => {
        const result = signUpSchema.safeParse({
            name: "Ana",
            email: " Ana@Example.com",
            password: "senha-longa",
            website: "",
        });

        expect(result.success && result.data.email).toBe("ana@example.com");
    });

    it("normalizes the email on forgot password", () => {
        const result = forgotPasswordSchema.safeParse({ email: "ANA@EXAMPLE.COM " });

        expect(result.success && result.data.email).toBe("ana@example.com");
    });

    it("refuses a blank email with the form's message", () => {
        const result = forgotPasswordSchema.safeParse({ email: "   " });

        expect(result.error?.issues[0]?.message).toBe(INVALID_EMAIL_MESSAGE);
    });

    it("refuses an address that is not an email with the form's message", () => {
        const result = forgotPasswordSchema.safeParse({ email: "ana.example.com" });

        expect(result.error?.issues[0]?.message).toBe(INVALID_EMAIL_MESSAGE);
    });
});
