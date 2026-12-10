import EllipsisIcon from "~icons/lucide/ellipsis";
import PenIcon from "~icons/lucide/pen";
import TrashIcon from "~icons/lucide/trash";
import { useState } from "react";
import type { ReactNode } from "react";
import type { EditView } from "#/modules/viral-formats/model/edit-view";
import { DeleteEditDialog } from "#/modules/viral-formats/ui/components/delete-edit-dialog";
import { RenameEditDialog } from "#/modules/viral-formats/ui/components/rename-edit-dialog";
import { Button } from "#/shared/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "#/shared/ui/dropdown-menu";

type EditDialog = "rename" | "delete";

/**
 * Rare and destructive actions live behind "⋯" beside the title. Deleting waits for the edit to
 * finish or fail: a render in flight still writes its file.
 */
export function EditActionsMenu({ edit }: { edit: EditView }): ReactNode {
    const [openDialog, setOpenDialog] = useState<EditDialog | null>(null);

    function closeWhenHidden(isOpen: boolean): void {
        if (isOpen === false) {
            setOpenDialog(null);
        }
    }

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon-sm" aria-label="Mais ações da edição">
                        <EllipsisIcon aria-hidden="true" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setOpenDialog("rename")}>
                        <PenIcon aria-hidden="true" />
                        Renomear
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        variant="destructive"
                        disabled={edit.status !== "done" && edit.status !== "failed"}
                        onSelect={() => setOpenDialog("delete")}
                    >
                        <TrashIcon aria-hidden="true" />
                        Excluir edição
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            <RenameEditDialog
                edit={edit}
                isOpen={openDialog === "rename"}
                onOpenChange={closeWhenHidden}
            />
            <DeleteEditDialog
                edit={edit}
                isOpen={openDialog === "delete"}
                onOpenChange={closeWhenHidden}
            />
        </>
    );
}
