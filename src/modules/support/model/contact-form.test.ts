import { describe, expect, it } from "vitest";
import { contactFormSchema } from "#/modules/support/model/contact-form";

const MESSAGE = "Não consigo enviar meu vídeo.";

describe("contactFormSchema", () => {
    it("accepts an email with spaces around it and stores it trimmed", () => {
        const result = contactFormSchema.safeParse({
            email: "  ana@example.com ",
            message: MESSAGE,
            website: "",
        });

        expect(result.success).toBe(true);
        expect(result.data?.email).toBe("ana@example.com");
    });

    it("stores the email in lowercase", () => {
        const result = contactFormSchema.safeParse({
            email: "Ana@Example.COM",
            message: MESSAGE,
            website: "",
        });

        expect(result.data?.email).toBe("ana@example.com");
    });

    it("refuses a text that is not an email", () => {
        const result = contactFormSchema.safeParse({
            email: "ana at example",
            message: MESSAGE,
            website: "",
        });

        expect(result.error?.issues[0]?.message).toBe("Digite um email válido.");
    });
});
