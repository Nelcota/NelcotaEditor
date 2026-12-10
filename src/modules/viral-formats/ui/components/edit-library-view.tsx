import { useRef } from "react";
import type { ReactNode } from "react";
import type { EditHistory } from "#/modules/viral-formats/model/edit-history";
import { chooseShownEdit, toEditLibrary } from "#/modules/viral-formats/model/edit-library";
import { EditDetailPanel } from "#/modules/viral-formats/ui/components/edit-detail-panel";
import { EditLibraryList } from "#/modules/viral-formats/ui/components/edit-library-list";
import { OpenBatchList } from "#/modules/viral-formats/ui/components/open-batch-list";
import { usePaneFocus } from "#/modules/viral-formats/ui/hooks/use-pane-focus";
import { cn } from "#/shared/ui/cn";

interface EditLibraryViewProps {
    history: EditHistory;
    /** The edit picked in the URL; null shows the newest finished one beside the list. */
    selectedEditId: string | null;
}

/**
 * Minhas edições as a list beside a player: the open batches on top, then every edit, the picked
 * one playing on the right. On a phone the player takes the list's place once an edit is picked.
 */
export function EditLibraryView({ history, selectedEditId }: EditLibraryViewProps): ReactNode {
    const listRef = useRef<HTMLElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const library = toEditLibrary(history);
    const edits = library.edits;
    const shown = chooseShownEdit(edits, selectedEditId);
    let pickedEditId: string | null = null;

    if (selectedEditId !== null && shown !== null) {
        pickedEditId = shown.edit.id;
    }

    usePaneFocus(pickedEditId, listRef, headingRef);

    return (
        <div className="@container grid gap-8">
            {library.openBatches.length > 0 && (
                <div className={cn(pickedEditId !== null && "@max-3xl:hidden")}>
                    <OpenBatchList batches={library.openBatches} />
                </div>
            )}
            {edits.length === 0 && (
                <p className="text-muted-foreground">
                    Nenhuma edição ainda. Elas aparecem aqui quando seu editor terminar.
                </p>
            )}
            {edits.length > 0 && (
                <div className="grid gap-6 @3xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] @3xl:items-start @3xl:gap-10">
                    <div className={cn(pickedEditId !== null && "@max-3xl:hidden")}>
                        <EditLibraryList
                            edits={edits}
                            shownEditId={shown?.edit.id ?? null}
                            listRef={listRef}
                        />
                    </div>
                    {shown !== null && (
                        <div
                            className={cn(
                                "@3xl:sticky @3xl:top-0",
                                pickedEditId === null && "@max-3xl:hidden",
                            )}
                        >
                            <EditDetailPanel item={shown} headingRef={headingRef} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
