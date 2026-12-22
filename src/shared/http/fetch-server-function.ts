import { X_TSS_SERIALIZED } from "@tanstack/react-start";

// Start decodes its own errors. A proxy can return plain JSON that Start would otherwise
// treat as a successful result, or an HTML error page that must never become UI copy.
export async function fetchServerFunction(
    input: RequestInfo | URL,
    init?: RequestInit,
): Promise<Response> {
    const response = await fetch(input, init);
    if (response.ok || response.headers.get(X_TSS_SERIALIZED) === "true") {
        return response;
    }

    throw new TypeError("Não foi possível concluir a solicitação. Tente de novo.");
}
