// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TicketReplyCard } from "#/modules/support/ui/components/ticket-reply-card";

vi.mock("@tanstack/react-router", () => ({ useBlocker: vi.fn() }));

const EMPTY_MESSAGE_ERROR = "Escreva a mensagem.";

afterEach(() => {
    cleanup();
});

function renderCard() {
    const user = userEvent.setup();
    const onSend = vi.fn(async (): Promise<void> => {});
    render(
        <QueryClientProvider client={new QueryClient()}>
            <TicketReplyCard hint="Também enviamos por email." onSend={onSend} />
        </QueryClientProvider>,
    );

    return { user, onSend, field: screen.getByLabelText("Responder") };
}

describe("TicketReplyCard", () => {
    it("shows the error of an empty answer on submit and focuses the field", async () => {
        const { user, onSend, field } = renderCard();

        await user.click(screen.getByRole("button", { name: "Enviar resposta" }));

        expect(await screen.findByText(EMPTY_MESSAGE_ERROR)).toBeDefined();
        expect(document.activeElement).toBe(field);
        expect(onSend).not.toHaveBeenCalled();
    });

    it("clears the error as soon as the answer is typed after a refused submit", async () => {
        const { user, field } = renderCard();
        await user.click(screen.getByRole("button", { name: "Enviar resposta" }));
        await screen.findByText(EMPTY_MESSAGE_ERROR);

        await user.type(field, "Obrigado");

        expect(screen.queryByText(EMPTY_MESSAGE_ERROR)).toBeNull();
        expect(field.getAttribute("aria-invalid")).toBe("false");
    });

    it("keeps the error of an empty answer when the field loses focus", async () => {
        const { user } = renderCard();
        await user.click(screen.getByRole("button", { name: "Enviar resposta" }));
        await screen.findByText(EMPTY_MESSAGE_ERROR);

        await user.tab();

        expect(screen.getByText(EMPTY_MESSAGE_ERROR)).toBeDefined();
    });

    it("shows no error while the answer is typed for the first time", async () => {
        const { user, field } = renderCard();

        await user.type(field, "a");
        await user.clear(field);

        expect(screen.queryByText(EMPTY_MESSAGE_ERROR)).toBeNull();
    });
});
