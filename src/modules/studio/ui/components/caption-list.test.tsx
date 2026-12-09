// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CaptionCue, StudioDraft } from "#/modules/clips/model/clip-studio";
import type { ClipView } from "#/modules/clips/model/clip-view";
import type { ClipStudioView } from "#/modules/studio/model/clip-studio-view";
import { CaptionList } from "#/modules/studio/ui/components/caption-list";
import { useStudioEditor } from "#/modules/studio/ui/hooks/use-studio-editor";
import { TooltipProvider } from "#/shared/ui/tooltip";

// Server functions are the network calls; outside the app's build they load the server's environment.
vi.mock("#/modules/studio/server/clip-studio-functions", () => ({
    saveClipDraft: vi.fn(),
    renderClipDraft: vi.fn(),
}));
vi.mock("#/modules/studio/server/clip-studio-snapshot-functions", () => ({}));
vi.mock("#/modules/videos/server/video-functions", () => ({}));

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

const CUES: Array<CaptionCue> = [
    {
        startSeconds: 10,
        endSeconds: 11,
        words: [{ text: "bom", startSeconds: 10, endSeconds: 11 }],
    },
    {
        startSeconds: 11,
        endSeconds: 12,
        words: [{ text: "dia", startSeconds: 11, endSeconds: 12 }],
    },
];

const APPLIED: StudioDraft = {
    startSeconds: 10,
    endSeconds: 40,
    aspectRatio: "vertical",
    captionStyle: "karaoke",
    captionColor: "yellow",
    captionSize: "medium",
    captionPosition: "bottom",
    captionFont: "montserrat",
    cues: CUES,
};

const STUDIO: ClipStudioView = {
    clip: CLIP,
    applied: APPLIED,
    draft: null,
    draftVersion: 3,
    videoDurationSeconds: 600,
    words: CUES.flatMap((cue) => cue.words),
};

function RenderingCaptionList({ openIndex }: { openIndex: number | null }): ReactNode {
    const editor = useStudioEditor("video-1", STUDIO, true);

    return (
        <CaptionList
            editor={editor}
            words={STUDIO.words}
            playingIndex={-1}
            openIndex={openIndex}
            onOpen={vi.fn()}
            onSeek={vi.fn()}
            isLocked={editor.isLocked}
        />
    );
}

function renderWhileRendering(openIndex: number | null): void {
    render(
        <QueryClientProvider client={new QueryClient()}>
            <TooltipProvider>
                <RenderingCaptionList openIndex={openIndex} />
            </TooltipProvider>
        </QueryClientProvider>,
    );
}

afterEach(() => {
    cleanup();
    window.localStorage.clear();
});

describe("CaptionList", () => {
    it("disables the cues while the clip renders", () => {
        renderWhileRendering(null);

        const cueButton = screen.getByRole("button", { name: /dia/ });

        expect(cueButton).toHaveProperty("disabled", true);
    });

    it("keeps the cue editor closed while the clip renders", () => {
        renderWhileRendering(0);

        expect(screen.queryByRole("textbox", { name: "Texto do bloco" })).toBeNull();
    });
});
