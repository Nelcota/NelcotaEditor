import ScissorsIcon from "~icons/lucide/scissors";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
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
import { toClipsSearch } from "#/modules/videos/model/clips-search";
import type { ClipsSearch } from "#/modules/videos/model/clips-search";
import {
    libraryClipsQueryOptions,
    libraryHighlightsQueryOptions,
} from "#/modules/videos/model/library-queries";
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
    const clipsQuery = useInfiniteQuery(libraryClipsQueryOptions(query));
    const highlightsQuery = useQuery(libraryHighlightsQueryOptions(query));
    const searchDraft = useSearchDraft(query, (next: string) =>
        track(onSearchChange(toClipsSearch(next))),
    );
    const pages = clipsQuery.data?.pages;
    const firstPage = pages?.[0];
    const highlightsPage = highlightsQuery.data;

    if (
        (clipsQuery.isError === true && firstPage === undefined) ||
        (highlightsQuery.isError === true && highlightsPage === undefined)
    ) {
        return (
            <ClipsLoadError
                errorCount={clipsQuery.errorUpdateCount + highlightsQuery.errorUpdateCount}
                onRetry={async () => {
                    await Promise.all([clipsQuery.refetch(), highlightsQuery.refetch()]);
                }}
            />
        );
    }

    if (pages === undefined || firstPage === undefined || highlightsPage === undefined) {
        return <ClipsLoading />;
    }

    if (firstPage.totalCount === 0 && query.length === 0) {
        return <NoClipsYet onMakeClips={onMakeClips} />;
    }

    return (
        <ClipLibrary
            highlights={highlightsPage.items}
            items={pages.flatMap((page) => page.items)}
            totalCount={firstPage.totalCount}
            readAt={new Date(clipsQuery.dataUpdatedAt)}
            search={searchDraft}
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
