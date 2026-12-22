import type { EditSessionStatus } from "#/modules/viral-formats/model/edit-session";
import type { EditStatus } from "#/modules/viral-formats/model/edit-status";

export type EditSessionStage =
    | "draft"
    | "preparing"
    | "send"
    | "received"
    | "editing"
    | "ready"
    | "attention";

export const EDIT_SESSION_STAGE_LABELS: Readonly<Record<EditSessionStage, string>> = {
    draft: "Rascunho",
    preparing: "Preparando os vídeos",
    send: "Envie o pedido no seu editor",
    received: "Recebido pelo seu editor",
    editing: "Editando",
    ready: "Pronto para baixar",
    attention: "Precisa de atenção",
};

export type VideoProgress = { isReady: boolean; hasFailed: boolean; editStatus: EditStatus | null };

export function toEditSessionStage(input: {
    status: EditSessionStatus;
    claudeReceivedAt: Date | null;
    videos: ReadonlyArray<VideoProgress>;
}): EditSessionStage {
    const { status, claudeReceivedAt } = input;
    // A raw video that failed can never be edited, so it does not hold the batch back.
    const videos = input.videos.filter((video) => video.hasFailed === false);

    if (status === "collecting") {
        return "draft";
    }

    if (videos.length === 0) {
        return "attention";
    }

    if (videos.some((video) => video.isReady === false)) {
        return "preparing";
    }

    // Edits still running come first, so the batch keeps refreshing until they finish.
    if (videos.some((video) => video.editStatus === "queued" || video.editStatus === "rendering")) {
        return "editing";
    }

    if (videos.some((video) => video.editStatus === "failed")) {
        return "attention";
    }

    if (videos.every((video) => video.editStatus === "done")) {
        return "ready";
    }

    if (claudeReceivedAt !== null || videos.some((video) => video.editStatus === "done")) {
        return "received";
    }

    return "send";
}
