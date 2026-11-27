export const EDITOR_MILESTONES = [
    "claude_connected",
    "first_upload",
    "first_ready",
    "first_download",
] as const;

export type EditorMilestone = (typeof EDITOR_MILESTONES)[number];

export interface EditTimings {
    handoffWaitMs: number | null;
    queueWaitMs: number | null;
    renderDurationMs: number | null;
}
