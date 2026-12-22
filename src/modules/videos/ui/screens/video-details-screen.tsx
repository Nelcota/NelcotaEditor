import ArrowLeftIcon from "~icons/lucide/arrow-left";
import RotateCwIcon from "~icons/lucide/rotate-cw";
import { useQuery } from "@tanstack/react-query";
import { Link, isNotFound } from "@tanstack/react-router";
import type { ComponentType, ReactNode } from "react";
import { StageCrewMascot } from "#/modules/videos/ui/components/stage-crew-mascot";
import { VideoHeader } from "#/modules/videos/ui/components/video-header";
import type { VideoPageSearch } from "#/modules/videos/model/video-page-search";
import { VideoPageTabs } from "#/modules/videos/ui/components/video-page-tabs";
import type { StudioTabProps } from "#/modules/videos/model/studio-tab-props";
import { videoDetailsQueryOptions } from "#/modules/videos/model/video-queries";
import { useIsInspectorHidden } from "#/shared/ui/inspector-toggle";
import { VideoResultSummary } from "#/modules/videos/ui/components/video-result-summary";
import { VideoInspector } from "#/modules/videos/ui/components/video-inspector";
import type { VideoDetails } from "#/modules/videos/model/video-views";
import { Button } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";
import { EmptyState } from "#/shared/ui/empty-state";
import { VideoNotFoundScreen } from "#/modules/videos/ui/screens/video-not-found-screen";
import { toErrorMessage } from "#/shared/ui/to-error-message";
import { Skeleton } from "#/shared/ui/skeleton";
import { AsyncButton } from "#/shared/ui/async-button";
import { useTrackPromise } from "#/shared/ui/use-track-promise";
import { useHasPainted } from "#/shared/ui/use-has-painted";
import { useVideoTabNavigation } from "#/modules/videos/ui/hooks/use-video-tab-navigation";

const SKELETON_CLIP_COUNT = 4;
const LOAD_FALLBACK_MESSAGE = "Confira sua conexão e tente de novo.";

// One shrinkable track: without it the grid sizes to its widest child (the tab list) and pushes
// the menu and the last tab past a 320px screen.
const PAGE_COLUMN_CLASS =
    "grid min-w-0 content-start grid-cols-[minmax(0,1fr)] gap-8 px-4 pt-4 pb-12 md:px-4 md:pt-6 xl:px-8";

function LoadingState() {
    return (
        <div
            className={cn(PAGE_COLUMN_CLASS, "gap-8")}
            aria-busy="true"
            aria-label="Carregando vídeo"
        >
            <div className="flex items-center gap-4">
                <Skeleton className="size-14 rounded-full" />
                <div className="grid flex-1 gap-2.5">
                    <Skeleton className="h-7 w-3/5" />
                    <Skeleton className="h-4 w-1/3" />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {Array.from({ length: SKELETON_CLIP_COUNT }, (_, index) => (
                    <Skeleton key={index} className="aspect-9/16 rounded-2xl" />
                ))}
            </div>
        </div>
    );
}

function LoadErrorState({
    message,
    onRetry,
}: {
    message: string;
    onRetry: () => Promise<unknown>;
}) {
    return (
        <div className={PAGE_COLUMN_CLASS}>
            <EmptyState
                art={<StageCrewMascot status="failed" className="size-14" />}
                title="Não foi possível abrir este vídeo"
                description={`${message} Ele pode ter sido excluído em outra aba ou o link está incompleto.`}
                action={
                    <div className="flex flex-wrap justify-center gap-2">
                        <AsyncButton variant="secondary" onAction={onRetry}>
                            <RotateCwIcon aria-hidden="true" />
                            Tentar de novo
                        </AsyncButton>
                        <Button asChild variant="ghost">
                            <Link to="/videos">
                                <ArrowLeftIcon aria-hidden="true" />
                                Voltar para seus vídeos
                            </Link>
                        </Button>
                    </div>
                }
            />
        </div>
    );
}

interface VideoWorkspaceProps {
    details: VideoDetails;
    search: VideoPageSearch;
    StudioTab: ComponentType<StudioTabProps>;
}

/** The Studio fills the window on its own: no page header, tabs or inspector around it. */
function StudioPage({ details, search, StudioTab }: VideoWorkspaceProps): ReactNode {
    const track = useTrackPromise();
    const goTo = useVideoTabNavigation(details.video.id, search);

    return (
        <StudioTab
            details={details}
            clipId={search.clip}
            onSelectClip={(clipId) => track(goTo("studio", clipId))}
            onShowClips={() => track(goTo("clips"))}
        />
    );
}

/**
 * The page column and, from lg, the inspector beside it, each scrolling on its own; the top bar's
 * toggle slides the inspector shut. It stays mounted at a fixed width while its column narrows to
 * zero, so its content never reflows; `invisible` takes it out of focus and the accessibility tree
 * once the slide ends. Below lg there is no toggle, so it always shows under the page.
 */
function VideoWorkspace({ details, search, StudioTab }: VideoWorkspaceProps): ReactNode {
    const video = details.video;
    const isInspectorHidden = useIsInspectorHidden();
    const isInspectorShown = isInspectorHidden === false;
    const hasPainted = useHasPainted();

    if (search.tab === "studio") {
        return <StudioPage details={details} search={search} StudioTab={StudioTab} />;
    }

    return (
        <div
            className={cn(
                "grid min-h-0 grid-cols-[minmax(0,1fr)] md:h-full md:overflow-y-auto md:scroll-py-2 lg:overflow-hidden",
                isInspectorShown === true && "lg:grid-cols-[minmax(0,1fr)_min(25rem,44%)]",
                isInspectorShown === false && "lg:grid-cols-[minmax(0,1fr)_0px]",
                hasPainted === true &&
                    "motion-safe:transition-[grid-template-columns] motion-safe:duration-200 motion-safe:ease-out",
            )}
        >
            <div className={cn(PAGE_COLUMN_CLASS, "lg:overflow-y-auto lg:scroll-py-2")}>
                <VideoHeader video={video} isInspectorShown={isInspectorShown} />
                {(search.tab === undefined || search.tab === "clips") && (
                    <VideoResultSummary video={video} />
                )}
                <VideoPageTabs details={details} search={search} />
            </div>
            <aside
                aria-label="Detalhes do vídeo"
                className={cn(
                    "min-w-0 lg:overflow-hidden lg:transition-[visibility] lg:duration-200",
                    isInspectorShown === false && "lg:invisible",
                )}
            >
                <div className="h-full border-t bg-inspector px-4 py-8 md:px-6 lg:w-full lg:overflow-y-auto lg:scroll-py-2 lg:border-t-0 lg:border-s">
                    <VideoInspector details={details} />
                </div>
            </aside>
        </div>
    );
}

interface VideoDetailsScreenProps {
    videoId: string;
    search: VideoPageSearch;
    StudioTab: ComponentType<StudioTabProps>;
}

export function VideoDetailsScreen({ videoId, search, StudioTab }: VideoDetailsScreenProps) {
    const detailsQuery = useQuery(videoDetailsQueryOptions(videoId));
    const details = detailsQuery.data;

    // Deleted in another tab while this page was open: the poll answers not found over old data.
    if (isNotFound(detailsQuery.error) === true) {
        return <VideoNotFoundScreen />;
    }

    if (detailsQuery.isError === true && details === undefined) {
        return (
            <LoadErrorState
                message={toErrorMessage(detailsQuery.error, LOAD_FALLBACK_MESSAGE)}
                onRetry={async () => {
                    await detailsQuery.refetch();
                }}
            />
        );
    }

    if (details === undefined) {
        return <LoadingState />;
    }

    return <VideoWorkspace details={details} search={search} StudioTab={StudioTab} />;
}
