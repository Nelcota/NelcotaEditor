// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { RenderHookResult } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StudioDraft } from "#/modules/clips/model/clip-studio";
import type { ClipView } from "#/modules/clips/model/clip-view";
import type {
    ClipStudioView,
    RenderDraftResult,
    SaveDraftResult,
} from "#/modules/studio/model/clip-studio-view";
import { clipStudioQueryKey } from "#/modules/studio/model/studio-queries";
import { renderClipDraft, saveClipDraft } from "#/modules/studio/server/clip-studio-functions";
import { getClipStudioSnapshot } from "#/modules/studio/server/clip-studio-snapshot-functions";
import type { ClipStudioSnapshot } from "#/modules/studio/server/clip-studio-snapshot-functions";
import { useStudioEditor } from "#/modules/studio/ui/hooks/use-studio-editor";
import type { StudioEditor } from "#/modules/studio/ui/hooks/use-studio-editor";

// Server functions are the network calls; outside the app's build they load the server's environment.
vi.mock("#/modules/studio/server/clip-studio-functions", () => ({
    saveClipDraft: vi.fn(),
    renderClipDraft: vi.fn(),
}));
vi.mock("#/modules/studio/server/clip-studio-snapshot-functions", () => ({
    getClipStudioSnapshot: vi.fn(),
}));
vi.mock("#/modules/videos/server/video-functions", () => ({}));

const VIDEO_ID = "video-1";

const CLIP: ClipView = {
    id: "clip-1",
    position: 0,
    title: "Abertura",
    reason: "Começo forte",
    startSeconds: 10,
    endSeconds: 40,
    score: 90,
    status: "done",
    aspectRatio: "vertical",
    captionStyle: "karaoke",
    fileUrl: null,
    downloadUrl: null,
    posterUrl: null,
    sharePath: null,
    isShared: false,
};

const APPLIED_SETTINGS: Omit<StudioDraft, "cues"> = {
    startSeconds: 10,
    endSeconds: 40,
    aspectRatio: "vertical",
    captionStyle: "karaoke",
    captionColor: "yellow",
    captionSize: "medium",
    captionPosition: "bottom",
    captionFont: "montserrat",
};

const APPLIED: StudioDraft = { ...APPLIED_SETTINGS, cues: [] };

const STUDIO: ClipStudioView = {
    clip: CLIP,
    applied: APPLIED,
    draft: null,
    draftVersion: 3,
    videoDurationSeconds: 600,
    words: [],
};

/** Another tab rendered a new color: the applied draft itself moved on. */
const THEIR_SNAPSHOT: ClipStudioSnapshot = {
    clip: CLIP,
    appliedSettings: { ...APPLIED_SETTINGS, captionColor: "green" },
    appliedCues: [],
    draft: null,
    draftVersion: 5,
    videoDurationSeconds: 600,
};

function renderEditor(queryClient: QueryClient): RenderHookResult<StudioEditor, unknown> {
    const wrapper = ({ children }: { children: ReactNode }): ReactNode => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    return renderHook(() => useStudioEditor(VIDEO_ID, STUDIO, false), { wrapper });
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.localStorage.clear();
});

describe("useStudioEditor", () => {
    it("brings the other tab's applied draft into the cache when taking theirs", async () => {
        vi.mocked(getClipStudioSnapshot).mockResolvedValue(THEIR_SNAPSHOT);
        const queryClient = new QueryClient();
        const queryKey = clipStudioQueryKey(VIDEO_ID, CLIP.id);
        queryClient.setQueryData(queryKey, { ...THEIR_SNAPSHOT, draftVersion: 3 });
        const rendered = renderEditor(queryClient);

        await act(async () => {
            await rendered.result.current.takeTheirs();
        });

        expect(queryClient.getQueryData(queryKey)).toEqual(THEIR_SNAPSHOT);
    });

    it("refuses edits while the render request is on its way", async () => {
        vi.mocked(saveClipDraft).mockResolvedValue({ kind: "saved", draftVersion: 4 });
        const renderRequest: { finish: ((result: RenderDraftResult) => void) | null } = {
            finish: null,
        };
        const pendingRender = new Promise<RenderDraftResult>((resolve) => {
            renderRequest.finish = resolve;
        });
        vi.mocked(renderClipDraft).mockReturnValue(pendingRender);
        const rendered = renderEditor(new QueryClient());
        act(() => {
            rendered.result.current.updateSettings({ captionColor: "green" });
        });
        let renderOutcome: Promise<unknown> = Promise.resolve();
        act(() => {
            renderOutcome = rendered.result.current.render();
        });
        await waitFor(() => expect(rendered.result.current.isSendingRender).toBe(true));

        act(() => {
            rendered.result.current.updateSettings({ captionColor: "white" });
        });

        expect(rendered.result.current.draft.captionColor).toBe("green");
        await act(async () => {
            renderRequest.finish?.({ kind: "queued" });
            await renderOutcome;
        });
    });

    it("leaves nothing unsaved after a render whose save was still on its way", async () => {
        const save: { finish: ((result: SaveDraftResult) => void) | null } = { finish: null };
        const pendingSave = new Promise<SaveDraftResult>((resolve) => {
            save.finish = resolve;
        });
        vi.mocked(saveClipDraft).mockReturnValueOnce(pendingSave);
        vi.mocked(saveClipDraft).mockResolvedValue({ kind: "saved", draftVersion: 5 });
        vi.mocked(renderClipDraft).mockResolvedValue({ kind: "queued" });
        const rendered = renderEditor(new QueryClient());
        act(() => {
            rendered.result.current.updateSettings({ captionColor: "green" });
        });
        let renderOutcome: Promise<unknown> = Promise.resolve();
        act(() => {
            renderOutcome = rendered.result.current.render();
        });
        await waitFor(() => expect(rendered.result.current.isSendingRender).toBe(true));
        act(() => {
            rendered.result.current.updateSettings({ captionColor: "white" });
        });
        await act(async () => {
            save.finish?.({ kind: "saved", draftVersion: 4 });
            await renderOutcome;
        });
        const savesBefore = vi.mocked(saveClipDraft).mock.calls.length;

        await act(async () => {
            await rendered.result.current.autosave.flush();
        });

        expect(vi.mocked(saveClipDraft).mock.calls.length).toBe(savesBefore);
    });
});
