import ClapperboardIcon from "~icons/lucide/clapperboard";
import RotateCwIcon from "~icons/lucide/rotate-cw";
import SearchXIcon from "~icons/lucide/search-x";
import { useIsMutating, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { ReactNode } from "react";
import captionFontsCss from "#/modules/studio/ui/screens/studio-tab.css?url";
import { isVideoFinished } from "#/modules/video-records/model/video-status";
import type { StudioTabProps } from "#/modules/videos/model/studio-tab-props";
import { rankClips } from "#/modules/videos/model/clip-ranking";
import {
    clipDraftLeaveSaveKey,
    clipStudioQueryKey,
    clipStudioQueryOptions,
    studioWordsQueryOptions,
} from "#/modules/studio/model/studio-queries";
import { StudioFrame } from "#/modules/studio/ui/components/studio-frame";
import { StudioWorkspace } from "#/modules/studio/ui/components/studio-workspace";
import type { ClipStudioState } from "#/modules/studio/model/clip-studio-view";
import { toClipStudioState } from "#/modules/studio/model/to-clip-studio-state";
import { pickStudioClip } from "#/modules/studio/model/pick-studio-clip";
import type { StudioClipPick } from "#/modules/studio/model/pick-studio-clip";
import type { ClipView } from "#/modules/clips/model/clip-view";
import { Button } from "#/shared/ui/button";
import { EmptyState } from "#/shared/ui/empty-state";
import { Skeleton } from "#/shared/ui/skeleton";
import { STAGE_CREW } from "#/modules/videos/model/stage-crew";
import { Mascot } from "#/shared/ui/mascot";
import { toErrorMessage } from "#/shared/ui/to-error-message";
import { useTrackPromise } from "#/shared/ui/use-track-promise";

const LOAD_FALLBACK_MESSAGE = "Confira sua conexão e tente de novo.";

function StudioLoading(): ReactNode {
    return (
        <div
            role="status"
            aria-busy="true"
            className="grid grid-cols-[minmax(0,1fr)] gap-px @4xl/studio:h-full @4xl/studio:grid-cols-[400px_minmax(0,1fr)]"
        >
            <span className="sr-only">Carregando o Studio</span>
            <Skeleton className="order-last h-80 rounded-none @4xl/studio:order-none @4xl/studio:h-full" />
            <Skeleton className="h-[min(46dvh,520px)] rounded-none @4xl/studio:h-full" />
        </div>
    );
}

function NotReady({ details, onShowClips }: Pick<StudioTabProps, "details" | "onShowClips">) {
    return (
        <EmptyState
            art={<Mascot index={STAGE_CREW[details.video.status]} className="size-14" />}
            title="O Studio abre quando os cortes ficarem prontos"
            description="Sem a transcrição e os cortes ainda não dá para editar trecho nem legendas. Acompanhe o andamento em Cortes."
            action={
                <Button variant="secondary" onClick={onShowClips}>
                    <ClapperboardIcon aria-hidden="true" />
                    Acompanhar em Cortes
                </Button>
            }
        />
    );
}

interface ClipMissingProps {
    bestClip: ClipView;
    onSelectClip: (clipId: string) => void;
    onShowClips: () => void;
}

/** A link to a clip this video no longer has: say so instead of editing another one. */
function ClipMissing({ bestClip, onSelectClip, onShowClips }: ClipMissingProps): ReactNode {
    return (
        <EmptyState
            art={<SearchXIcon className="size-8 text-muted-foreground" aria-hidden="true" />}
            title="Corte não encontrado"
            description="O link pode estar incompleto ou este vídeo não tem mais esse corte."
            action={
                <div className="flex flex-wrap justify-center gap-2">
                    <Button variant="secondary" onClick={() => onSelectClip(bestClip.id)}>
                        Abrir o melhor corte
                    </Button>
                    <Button variant="ghost" onClick={onShowClips}>
                        <ClapperboardIcon aria-hidden="true" />
                        Ver os cortes
                    </Button>
                </div>
            }
        />
    );
}

function toSelectedClip(pick: StudioClipPick): ClipView | undefined {
    if (pick.kind === "found") {
        return pick.clip;
    }

    return undefined;
}

/** Picks the clip, loads what it needs and hands it to the workspace. */
function StudioTabContent({ details, clipId, onSelectClip, onShowClips }: StudioTabProps) {
    const track = useTrackPromise();
    const video = details.video;
    const rankedClips = rankClips(details.clips);
    const pick = pickStudioClip(rankedClips, clipId);
    const selectedClip = toSelectedClip(pick);
    const queryClient = useQueryClient();
    const selectedClipId = selectedClip?.id ?? null;
    const studioQuery = useQuery({
        ...clipStudioQueryOptions(video.id, selectedClipId ?? ""),
        enabled: selectedClipId !== null,
    });
    // Runs alongside the clip's state, not after it, and is reused when another clip opens.
    const wordsQuery = useQuery({
        ...studioWordsQueryOptions(video.id),
        enabled: selectedClipId !== null,
    });
    // The clip's last Studio may still be saving on its way out; opening before that lands would
    // start from the version the save replaces.
    const pendingLeaveSaves = useIsMutating({
        mutationKey: clipDraftLeaveSaveKey(video.id, selectedClipId ?? ""),
    });
    const isFinished = isVideoFinished(video.status);
    const snapshot = studioQuery.data;
    const words = wordsQuery.data;
    // The compiler keeps this value while the query data stays the same, so the applied draft
    // keeps its identity between renders.
    let studio: ClipStudioState | undefined = undefined;

    if (snapshot !== undefined && words !== undefined) {
        studio = toClipStudioState(snapshot, words);
    }

    // When Brasa finishes, the clip's applied version and file are new.
    useEffect(() => {
        if (isFinished === false || selectedClipId === null) {
            return;
        }

        track(
            queryClient.invalidateQueries({
                queryKey: clipStudioQueryKey(video.id, selectedClipId),
            }),
        );
    }, [isFinished, queryClient, track, video.id, selectedClipId]);

    if (pick.kind === "missing") {
        return (
            <StudioFrame videoId={video.id} clipId={undefined}>
                <ClipMissing
                    bestClip={pick.bestClip}
                    onSelectClip={onSelectClip}
                    onShowClips={onShowClips}
                />
            </StudioFrame>
        );
    }

    if (selectedClip === undefined) {
        return (
            <StudioFrame videoId={video.id} clipId={clipId}>
                <NotReady details={details} onShowClips={onShowClips} />
            </StudioFrame>
        );
    }

    const loadError = studioQuery.error ?? wordsQuery.error;

    if (loadError !== null && (studio === undefined || words === undefined)) {
        return (
            <StudioFrame videoId={video.id} clipId={clipId}>
                <EmptyState
                    art={<Mascot index={STAGE_CREW.failed} className="size-14" />}
                    title="Não foi possível abrir o Studio"
                    description={toErrorMessage(loadError, LOAD_FALLBACK_MESSAGE)}
                    action={
                        <Button
                            variant="secondary"

                            onClick={() =>
                                track(Promise.all([studioQuery.refetch(), wordsQuery.refetch()]))
                            }
                        >
                            <RotateCwIcon aria-hidden="true" />
                            Tentar de novo
                        </Button>
                    }
                />
            </StudioFrame>
        );
    }

    if (studio === undefined || words === undefined || pendingLeaveSaves > 0) {
        return (
            <StudioFrame videoId={video.id} clipId={selectedClip.id} isFilling={true}>
                <StudioLoading />
            </StudioFrame>
        );
    }

    return (
        <StudioWorkspace
            key={selectedClip.id}
            video={video}
            studio={{ ...studio, words, clip: selectedClip }}
            rankedClips={rankedClips}
            onSelectClip={onSelectClip}
        />
    );
}

/** The Studio tab, with the caption faces only it previews (React hoists the link into the head). */
export function StudioTab(props: StudioTabProps): ReactNode {
    return (
        <>
            <link rel="stylesheet" href={captionFontsCss} precedence="default" />
            <StudioTabContent {...props} />
        </>
    );
}
