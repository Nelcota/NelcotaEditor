import type { ReactNode } from "react";
import { ClipMaker } from "#/modules/videos/ui/components/clip-maker";
import { useReturnFocus } from "#/modules/videos/ui/hooks/use-return-focus";
import { cn } from "#/shared/ui/cn";
import { Dialog, DialogContent } from "#/shared/ui/dialog";
import { STEP_DIALOG_CONTENT_CLASS } from "#/shared/ui/step-dialog-frame";

interface MakeClipsDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

/** The clip maker on demand: Meus cortes is mostly visited to find and download clips. */
export function MakeClipsDialog({ isOpen, onOpenChange }: MakeClipsDialogProps): ReactNode {
    const returnFocus = useReturnFocus(isOpen);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent
                onCloseAutoFocus={returnFocus}
                className={cn(STEP_DIALOG_CONTENT_CLASS, "sm:max-w-2xl")}
            >
                <ClipMaker />
            </DialogContent>
        </Dialog>
    );
}
