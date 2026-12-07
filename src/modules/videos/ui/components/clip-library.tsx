import SearchXIcon from "~icons/lucide/search-x";
import type { ReactNode } from "react";
import { groupClipsByPeriod } from "#/modules/videos/model/clip-period";
import type { LibraryClip } from "#/modules/videos/model/video-views";
import { ClipHighlights } from "#/modules/videos/ui/components/clip-highlights";
import { ClipLine } from "#/modules/videos/ui/components/clip-line";
import { pluralize } from "#/shared/ui/pluralize";
import { Button } from "#/shared/ui/button";
import { EmptyState } from "#/shared/ui/empty-state";
import { SearchField } from "#/shared/ui/search-field";
import { useTrackPromise } from "#/shared/ui/use-track-promise";

interface NextPage {
    hasNextPage: boolean;
    isFetching: boolean;
    hasFailed: boolean;
    onLoadMore: () => Promise<void>;
}

interface ClipLibraryProps {
    highlights: Array<LibraryClip>;
    /** The newest-first pages loaded so far, in order. */
    items: Array<LibraryClip>;
    /** Every clip that matches the search, loaded or not. */
    totalCount: number;
    /** When the clips were read, so the server and the browser put them in the same week. */
    readAt: Date;
    search: { draft: string; setDraft: (value: string) => void };
    nextPage: NextPage;
}

function NoClipMatch({ query, onClear }: { query: string; onClear: () => void }) {
    return (
        <EmptyState
            art={<SearchXIcon className="size-8 text-muted-foreground" aria-hidden="true" />}
            title={`Nenhum corte com “${query.trim()}”`}
            description="A busca olha o título do corte e o do vídeo."
            action={
                <Button variant="secondary" onClick={onClear}>
                    Limpar busca
                </Button>
            }
        />
    );
}

function LoadMoreClips({ nextPage }: { nextPage: NextPage }): ReactNode {
    const track = useTrackPromise();

    if (nextPage.hasNextPage === false) {
        return null;
    }

    return (
        <div className="grid justify-items-center gap-2">
            {nextPage.hasFailed === true && (
                <p role="alert" className="text-sm text-destructive">
                    Não foi possível carregar mais cortes. Tente de novo.
                </p>
            )}
            <Button
                variant="secondary"
                disabled={nextPage.isFetching}
                aria-busy={nextPage.isFetching}
                onClick={() => track(nextPage.onLoadMore())}
            >
                Carregar mais cortes
            </Button>
        </div>
    );
}

function ClipPeriods({ items, readAt }: { items: Array<LibraryClip>; readAt: Date }): ReactNode {
    return groupClipsByPeriod(items, readAt).map((group) => {
        const headingId = `clip-period-${group.id}`;

        return (
            <section key={group.id} aria-labelledby={headingId} className="grid gap-1">
                <h2 id={headingId} className="text-lg font-bold">
                    {group.title}
                </h2>
                <ul className="divide-y divide-border">
                    {group.items.map((item) => (
                        <ClipLine key={item.clip.id} item={item} />
                    ))}
                </ul>
            </section>
        );
    });
}

/** The best clips large on top, then the others as short lines by week, newest first. */
export function ClipLibrary(props: ClipLibraryProps): ReactNode {
    const { highlights, items, totalCount, readAt, search, nextPage } = props;
    const highlightIds = new Set(highlights.map((item) => item.clip.id));
    const others = items.filter((item) => highlightIds.has(item.clip.id) === false);
    const countLabel = `${totalCount} ${pluralize(totalCount, "corte", "cortes")}`;

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <SearchField
                    label="Buscar por corte ou vídeo"
                    placeholder="Pesquisar"
                    value={search.draft}
                    onValueChange={search.setDraft}
                />
                <p role="status" className="text-meta text-muted-foreground tabular-nums">
                    {countLabel}
                </p>
            </div>
            {totalCount === 0 && (
                <NoClipMatch query={search.draft} onClear={() => search.setDraft("")} />
            )}
            <ClipHighlights items={highlights} />
            <ClipPeriods items={others} readAt={readAt} />
            <LoadMoreClips nextPage={nextPage} />
        </div>
    );
}
