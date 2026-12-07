import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { DEFAULT_PREFERENCES } from "#/modules/preferences/model/preferences";
import { preferencesQueryOptions } from "#/modules/preferences/model/preferences-queries";
import { NewVideoWizard } from "#/modules/videos/ui/components/new-video-wizard";
import { useReturnFocus } from "#/modules/videos/ui/hooks/use-return-focus";
import { cn } from "#/shared/ui/cn";
import { Dialog, DialogContent } from "#/shared/ui/dialog";
import { STEP_DIALOG_CONTENT_CLASS, STEP_DIALOG_WIDE_CLASS } from "#/shared/ui/step-dialog-frame";

interface NewVideoDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

/** The wizard opens the new video's page when it finishes, which also closes this dialog. */
export function NewVideoDialog({ isOpen, onOpenChange }: NewVideoDialogProps): ReactNode {
    const preferencesQuery = useQuery(preferencesQueryOptions());
    // The form starts from the saved preferences; until they load, the app defaults.
    const savedPreferences = preferencesQuery.data;
    const preferences = savedPreferences ?? DEFAULT_PREFERENCES;
    const defaultClipCount = preferences.defaultClipCount;
    const defaultClipLength = preferences.defaultClipLength;
    const defaultLanguage = preferences.transcriptionLanguage;
    const returnFocus = useReturnFocus(isOpen);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            {/* A fixed height, so the dialog never jumps from one step to the next. */}
            <DialogContent
                onCloseAutoFocus={returnFocus}
                className={cn(STEP_DIALOG_CONTENT_CLASS, STEP_DIALOG_WIDE_CLASS)}
            >
                {/* Closing unmounts the wizard, so each opening starts fresh. The key only restarts
                    it when the saved preferences first arrive; a later refetch must not wipe what
                    the person already picked or the file being sent. */}
                <NewVideoWizard
                    key={String(savedPreferences !== undefined)}
                    defaultClipCount={defaultClipCount}
                    defaultClipLength={defaultClipLength}
                    defaultLanguage={defaultLanguage}
                />
            </DialogContent>
        </Dialog>
    );
}
