import type { ReactNode } from "react";
import { ClipMaker } from "#/modules/videos/ui/components/clip-maker";
import { useReturnFocus } from "#/modules/videos/ui/hooks/use-return-focus";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "#/shared/ui/dialog";

interface MakeClipsDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

/** The clip maker on demand: Meus cortes is mostly visited to find and download clips. */
export function MakeClipsDialog({ isOpen, onOpenChange }: MakeClipsDialogProps): ReactNode {
    const returnFocus = useReturnFocus(isOpen);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent onCloseAutoFocus={returnFocus} className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Gerar cortes</DialogTitle>
                    <DialogDescription>
                        Cole o link de um vídeo longo. O Editor escolhe os melhores trechos.
                    </DialogDescription>
                </DialogHeader>
                <ClipMaker />
            </DialogContent>
        </Dialog>
    );
}
