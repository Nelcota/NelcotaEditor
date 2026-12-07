// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ReplyForm } from "#/shared/ui/reply-form";

vi.mock("@tanstack/react-router", () => ({ useBlocker: vi.fn() }));

const EMPTY_MESSAGE_ERROR = "Escreva a resposta.";
const MESSAGE_SCHEMA = z.string().trim().min(1, EMPTY_MESSAGE_ERROR);

afterEach(() => {
    cleanup();
});

function renderForm() {
    const user = userEvent.setup();
    const onSend = vi.fn(async (): Promise<void> => {});
    render(
        <QueryClientProvider client={new QueryClient()}>
            <ReplyForm messageSchema={MESSAGE_SCHEMA} label="Responder" onSend={onSend} />
        </QueryClientProvider>,
    );

    return { user, onSend, field: screen.getByLabelText("Responder") };
}

describe("ReplyForm", () => {
    it("keeps the error of an empty answer when the field loses focus", async () => {
        const { user } = renderForm();
        await user.click(screen.getByRole("button", { name: "Enviar resposta" }));
        await screen.findByText(EMPTY_MESSAGE_ERROR);

        await user.tab();

        expect(screen.getByText(EMPTY_MESSAGE_ERROR)).toBeDefined();
    });

    it("clears the error as soon as the answer is typed after a refused submit", async () => {
        const { user, field } = renderForm();
        await user.click(screen.getByRole("button", { name: "Enviar resposta" }));
        await screen.findByText(EMPTY_MESSAGE_ERROR);

        await user.type(field, "Obrigado");

        expect(screen.queryByText(EMPTY_MESSAGE_ERROR)).toBeNull();
    });
});
