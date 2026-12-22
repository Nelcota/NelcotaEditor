import { z } from "zod";
import type {
    EditFormatAsset,
    QueuedEditAsset,
} from "#/modules/viral-formats/model/edit-format-asset";
import { EDIT_FORMATS } from "#/modules/viral-formats/model/edit-status";
import type { EditFormat } from "#/modules/viral-formats/model/edit-status";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import type { EditSessionStage } from "#/modules/viral-formats/model/edit-session-stage";
import type { VideoStatus } from "#/modules/video-records/model/video-status";

/**
 * collecting: the person is still adding raw videos and adjustments. queued: the request is ready
 * to copy to Claude, which can then find the batch in its queue.
 */
export const EDIT_SESSION_STATUSES = ["collecting", "queued"] as const;

export type EditSessionStatus = (typeof EDIT_SESSION_STATUSES)[number];

export const EDIT_SESSION_REQUEST_LABEL = "Preparar pedido para o seu editor";

/** One batch is one sitting for Claude; more videos go in another edit. */
export const MAX_SESSION_VIDEOS = 20;
/** Raw videos in these statuses can never be edited. */
export const UNUSABLE_VIDEO_STATUSES = [
    "failed",
    "cancelled",
] as const satisfies ReadonlyArray<VideoStatus>;
export const EMPTY_SESSION_MESSAGE = "Adicione pelo menos um vídeo para preparar o pedido.";
export const MAX_SESSION_NOTE_LENGTH = 1000;
/** Enough room to steer a batch; a longer back and forth belongs in Claude itself. */
export const MAX_SESSION_NOTES = 30;
/** The sidebar and Minhas edições show the latest ones. */
export const MAX_LISTED_SESSIONS = 30;

const FORMAT_NAMES: Readonly<Record<EditFormat, string>> = {
    "split-screen": "Tela dividida",
    "this-or-that": "Contraste",
    generic: "Dinâmico gamificado",
    hacking: "Hacking",
    ranking: "Ranking",
    "dynamic-captions": "Legenda Dinâmica",
    yap: "Yap",
};

export function toFormatName(format: EditFormat): string {
    return FORMAT_NAMES[format];
}

/** "Tela dividida #2": the format and the person's count of edits in it. */
export function toEditSessionTitle(format: EditFormat, number: number): string {
    if (Number.isSafeInteger(number) === false || number < 1) {
        throw new RangeError(`An edit session number starts at 1, got ${String(number)}`);
    }

    return `${toFormatName(format)} #${number}`;
}

export const editSessionIdInputSchema = z.object({ sessionId: z.uuid() });
export const editWorkspaceSearchSchema = z.object({ batch: z.uuid().optional().catch(undefined) });
export const editWorkspaceInputSchema = editSessionIdInputSchema.extend({
    batchId: z.uuid().optional(),
});

/** Hacking left the gallery: its older batches stay editable, but no new one is opened. */
const newBatchFormatSchema = z.enum(EDIT_FORMATS).exclude(["hacking"]);
export type NewBatchFormat = z.infer<typeof newBatchFormatSchema>;

export function isNewBatchFormat(format: string): format is NewBatchFormat {
    return newBatchFormatSchema.safeParse(format).success;
}

export const createEditSessionInputSchema = z.object({ format: newBatchFormatSchema });

export const sessionVideoInputSchema = z.object({ sessionId: z.uuid(), videoId: z.uuid() });

export const sessionAdjustmentSchema = z
    .string()
    .trim()
    .max(MAX_SESSION_NOTE_LENGTH, {
        error: `Use até ${MAX_SESSION_NOTE_LENGTH} caracteres.`,
    });
export const sessionNoteInputSchema = z.object({
    sessionId: z.uuid(),
    body: sessionAdjustmentSchema.min(1),
});
export const queueEditSessionInputSchema = editSessionIdInputSchema.extend({
    adjustment: sessionAdjustmentSchema.default(""),
});

export interface EditSessionSummary {
    id: string;
    title: string;
    format: EditFormat;
    status: EditSessionStatus;
    stage: EditSessionStage;
    videoCount: number;
    createdAt: string;
}

/** A raw video in the batch, with how far its storing and transcription got. */
export interface SessionVideo {
    id: string;
    title: string;
    status: VideoStatus;
    progressPercent: number;
    durationSeconds: number | null;
    sourceBytes: number | null;
    /** A frame the worker took, once the file was read; null before that. */
    thumbnailUrl: string | null;
    isReady: boolean;
    hasFailed: boolean;
}

export type EditWorkspaceSummary = Pick<EditSessionSummary, "id" | "title" | "format" | "stage">;

export interface EditWorkspace extends EditSessionView {
    workspaceId: string;
    batchTitle: string;
    previousBatches: Array<EditSessionSummary>;
    formatNotes: Array<SessionNote>;
    assets: Array<EditFormatAsset>;
}

export interface SessionNote {
    id: string;
    body: string;
    createdAt: string;
}

export interface EditSessionView extends EditSessionSummary {
    videos: Array<SessionVideo>;
    notes: Array<SessionNote>;
    edits: Array<EditView>;
}

/** At most this many queued batches go to Claude at once; the rest wait for the next call. */
export const MAX_QUEUED_SESSIONS_FOR_CLAUDE = 5;

/** What the person's Claude reads to edit a queued batch. */
export interface QueuedEditSession {
    sessionId: string;
    title: string;
    format: EditFormat;
    adjustments: Array<string>;
    assets: Array<QueuedEditAsset>;
    videos: Array<{
        videoId: string;
        title: string;
        durationSeconds: number | null;
        isTranscribed: boolean;
        hasEdit: boolean;
    }>;
}
