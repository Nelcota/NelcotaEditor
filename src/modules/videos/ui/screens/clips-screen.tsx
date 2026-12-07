import ScissorsIcon from "~icons/lucide/scissors";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";
import { ClipLibrary } from "#/modules/videos/ui/components/clip-library";
import { ClipsInProgress } from "#/modules/videos/ui/components/clips-in-progress";
import { MakeClipsDialog } from "#/modules/videos/ui/components/make-clips-dialog";
import {
    ClipsLoadError,
    ClipsLoading,
    NoClipsYet,
} from "#/modules/videos/ui/components/clips-screen-states";
import { DEFAULT_CLIP_ORDER } from "#/modules/videos/model/clip-order";
import type { ClipOrder } from "#/modules/videos/model/clip-order";
import { DEFAULT_CLIP_VIEW_MODE } from "#/modules/videos/model/clip-view-mode";
import type { ClipViewMode } from "#/modules/videos/model/clip-view-mode";
import { toClipsSearch } from "#/modules/videos/model/clips-search";
import type { ClipsSearch } from "#/modules/videos/model/clips-search";
import { libraryClipsQueryOptions } from "#/modules/videos/model/library-queries";
import { useSearchDraft } from "#/modules/videos/ui/hooks/use-search-draft";
import { Button } from "#/shared/ui/button";
import { useTrackPromise } from "#/shared/ui/use-track-promise";

interface ClipsScreenProps {
    search: ClipsSearch;
    onSearchChange: (search: ClipsSearch) => Promise<void>;
}

interface ClipsContentProps extends ClipsScreenProps {
    onMakeClips: () => void;
}

function ClipsContent({ search, onSearchChange, onMakeClips }: ClipsContentProps): ReactNode {
    const track = useTrackPromise();
    const query = search.q ?? "";
    const order = search.order ?? DEFAULT_CLIP_ORDER;
    const view = search.view ?? DEFAULT_CLIP_VIEW_MODE;
    const clipsQuery = useInfiniteQuery(libraryClipsQueryOptions({ query, order }));
    const searchDraft = useSearchDraft(query, (next: string) =>
        track(onSearchChange(toClipsSearch({ query: next, order, view }))),
    );
    const pages = clipsQuery.data?.pages;
    const firstPage = pages?.[0];

    if (clipsQuery.isError === true && firstPage === undefined) {
        return (
            <ClipsLoadError
                errorCount={clipsQuery.errorUpdateCount}
                onRetry={async () => {
                    await clipsQuery.refetch();
                }}
            />
        );
    }

    if (pages === undefined || firstPage === undefined) {
        return <ClipsLoading view={view} />;
    }

    if (firstPage.totalCount === 0 && query.length === 0) {
        return <NoClipsYet onMakeClips={onMakeClips} />;
    }

    return (
        <ClipLibrary
            items={pages.flatMap((page) => page.items)}
            totalCount={firstPage.totalCount}
            search={searchDraft}
            order={{
                value: order,
                onChange: (next: ClipOrder) =>
                    track(onSearchChange(toClipsSearch({ query, order: next, view }))),
            }}
            view={{
                value: view,
                onChange: (next: ClipViewMode) =>
                    track(onSearchChange(toClipsSearch({ query, order, view: next }))),
            }}
            nextPage={{
                hasNextPage: clipsQuery.hasNextPage,
                isFetching: clipsQuery.isFetchingNextPage,
                hasFailed: clipsQuery.isFetchNextPageError,
                onLoadMore: async () => {
                    await clipsQuery.fetchNextPage();
                },
            }}
        />
    );
}

/** Meus cortes: the clips fill the page; making new ones opens on demand. */
export function ClipsScreen(props: ClipsScreenProps): ReactNode {
    const [isMakerOpen, setIsMakerOpen] = useState(false);
    const openMaker = (): void => setIsMakerOpen(true);

    return (
        <div className="grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="grid gap-2">
                    <p className="text-xs font-bold tracking-eyebrow text-primary-ink uppercase">
                        Cortes
                    </p>
                    <h1 className="text-title font-extrabold tracking-[-0.02em] sm:text-4xl">
                        Meus cortes
                    </h1>
                </div>
                <Button size="lg" className="font-bold" onClick={openMaker}>
                    <ScissorsIcon aria-hidden="true" />
                    Gerar cortes
                </Button>
            </header>
            <ClipsInProgress />
            <ClipsContent
                search={props.search}
                onSearchChange={props.onSearchChange}
                onMakeClips={openMaker}
            />
            <MakeClipsDialog isOpen={isMakerOpen} onOpenChange={setIsMakerOpen} />
        </div>
    );
}
