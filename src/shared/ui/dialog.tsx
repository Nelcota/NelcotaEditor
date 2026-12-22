import XIcon from "~icons/lucide/x";
import { createContext, use, useId } from "react";
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react";
import { Slot } from "radix-ui";
import { cn } from "#/shared/ui/cn";

interface DialogProps {
    open: boolean;
    onOpenChange: (isOpen: boolean) => void;
    children: ReactNode;
}

interface DialogParts {
    id: string;
    close: () => void;
}

const DialogContext = createContext<DialogParts | null>(null);

function useDialog(): DialogParts {
    const dialog = use(DialogContext);
    if (dialog === null) {
        throw new Error("Dialog controls need a parent Dialog");
    }

    return dialog;
}

export function Dialog({ open, onOpenChange, children }: DialogProps): ReactNode {
    const id = useId();
    if (open === false) {
        return null;
    }

    return (
        <DialogContext value={{ id, close: () => onOpenChange(false) }}>{children}</DialogContext>
    );
}

// Closing before React removes the node also restores focus when a form finishes successfully.
function showDialog(element: HTMLDialogElement | null): (() => void) | undefined {
    if (element === null) {
        return undefined;
    }

    // A menu item disappears while its dialog is open. Its menu button stays on the page.
    const menu = document.activeElement?.closest('[role="menu"]');
    const triggerId = menu?.getAttribute("aria-labelledby") ?? "main";
    element.showModal();
    if ("closedBy" in HTMLDialogElement.prototype === false) {
        element.addEventListener("click", dismissBackdrop);
    }

    return () => {
        element.removeEventListener("click", dismissBackdrop);
        element.close();

        const active = document.activeElement;
        if (active === document.body || element.contains(active)) {
            const target = document.getElementById(triggerId) ?? document.getElementById("main");
            target?.focus({ preventScroll: true });
        }
    };
}

function dismissBackdrop(event: MouseEvent): void {
    const dialog = event.currentTarget;
    if (dialog instanceof HTMLDialogElement === false || event.target !== dialog) {
        return;
    }

    const bounds = dialog.getBoundingClientRect();
    const { clientX, clientY } = event;
    if (
        clientX < bounds.left ||
        clientX > bounds.right ||
        clientY < bounds.top ||
        clientY > bounds.bottom
    ) {
        dialog.close();
    }
}

interface DialogPartProps {
    className?: string;
    children: ReactNode;
}

export function DialogContent({ className, children }: DialogPartProps): ReactNode {
    const { id, close } = useDialog();

    return (
        <dialog
            id={id}
            ref={showDialog}
            data-slot="dialog-content"
            aria-labelledby={id + "-title"}
            aria-describedby={id + "-description"}
            closedby="any"
            onClose={(event) => {
                // A queued close event can arrive after Strict Mode has reopened the same dialog.
                if (event.currentTarget.open === false) {
                    close();
                }
            }}
            className={cn(
                "fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] grid-cols-1 gap-5 overflow-y-auto overscroll-contain rounded-xl border border-card-border bg-popover p-(--dialog-padding) text-popover-foreground [--dialog-padding:--spacing(6)] wrap-anywhere backdrop:bg-black/35 dark:backdrop:bg-black/70 open:grid motion-safe:open:animate-in motion-safe:open:duration-150 motion-safe:open:fade-in-0 motion-safe:open:zoom-in-98 sm:max-w-xl",
                className,
            )}
        >
            {children}
            <DialogClose>
                <button
                    type="button"
                    data-slot="dialog-close"
                    className="absolute top-[calc(var(--dialog-padding)-0.125rem)] right-[calc(var(--dialog-padding)-0.375rem)] grid size-8 pointer-coarse:top-[calc(var(--dialog-padding)-0.5rem)] pointer-coarse:right-[calc(var(--dialog-padding)-0.75rem)] pointer-coarse:size-11 place-items-center rounded-md text-muted-foreground outline-none transition-[color,background-color,box-shadow,scale] hover:bg-accent hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99 [&_svg]:size-5"
                >
                    <XIcon aria-hidden="true" />
                    <span className="sr-only">Fechar</span>
                </button>
            </DialogClose>
        </dialog>
    );
}

export function DialogTitle({ className, children }: DialogPartProps): ReactNode {
    const { id } = useDialog();
    return (
        <h2 id={id + "-title"} className={className}>
            {children}
        </h2>
    );
}

export function DialogDescription({ className, children }: DialogPartProps): ReactNode {
    const { id } = useDialog();
    return (
        <p id={id + "-description"} className={className}>
            {children}
        </p>
    );
}

function closeWithoutCommandSupport(event: ReactMouseEvent<HTMLElement>): void {
    if ("commandForElement" in HTMLButtonElement.prototype || event.defaultPrevented) {
        return;
    }

    event.currentTarget.closest("dialog")?.close();
}

export function DialogClose({ children }: { children: ReactNode }): ReactNode {
    const { id } = useDialog();
    // Keep server and client markup identical for dialogs opened by a direct link.
    const command = { command: "close", commandfor: id };
    return (
        <Slot.Root
            {...command}
            onClick={closeWithoutCommandSupport}
            data-slot="dialog-close-action"
        >
            {children}
        </Slot.Root>
    );
}
