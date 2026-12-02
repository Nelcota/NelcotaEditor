import type { EditSessionStatus } from "#/modules/viral-formats/model/edit-session";
import type { EditStatus } from "#/modules/viral-formats/model/edit-status";

export type EditSessionStage = "draft" | "send" | "received" | "editing" | "ready" | "attention";

export const EDIT_SESSION_STAGE_LABELS: Readonly<Record<EditSessionStage, string>> = {
    draft: "Rascunho",
    send: "Envie o pedido no Claude",
    received: "Recebido pelo Claude",
    editing: "Editando",
    ready: "Pronto para baixar",
    attention: "Precisa de atenção",
};

type VideoProgress = { hasFailed: boolean; editStatus: EditStatus | null };

export function toEditSessionStage(input: {
    status: EditSessionStatus;
    claudeReceivedAt: Date | null;
    videos: ReadonlyArray<VideoProgress>;
}): EditSessionStage {
    const { status, claudeReceivedAt, videos } = input;

    if (status === "collecting") {
        return "draft";
    }

    if (videos.some((video) => video.hasFailed || video.editStatus === "failed")) {
        return "attention";
    }

    if (videos.length > 0 && videos.every((video) => video.editStatus === "done")) {
        return "ready";
    }

    if (videos.some((video) => video.editStatus === "queued" || video.editStatus === "rendering")) {
        return "editing";
    }

    if (claudeReceivedAt !== null || videos.some((video) => video.editStatus === "done")) {
        return "received";
    }

    return "send";
}
