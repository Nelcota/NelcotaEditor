import XIcon from "~icons/lucide/x";
import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "#/shared/ui/cn";

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
    return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogOverlay({
    className,
    ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
    return (
        <DialogPrimitive.Overlay
            data-slot="dialog-overlay"
            className={cn(
                "fixed inset-0 z-50 bg-black/35 dark:bg-black/70 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
                className,
            )}
            {...props}
        />
    );
}

function DialogContent({
    className,
    children,
    onOpenAutoFocus,
    onCloseAutoFocus,
    ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
    // Controlled dialogs can open from a button outside the Radix trigger tree.
    const opener = React.useRef<HTMLElement | null>(null);

    function rememberOpener(event: Event): void {
        const active = document.activeElement;
        if (active instanceof HTMLElement && active !== document.body) {
            opener.current = active;
        }

        onOpenAutoFocus?.(event);
    }

    function restoreFocus(event: Event): void {
        onCloseAutoFocus?.(event);
        const target = opener.current;
        opener.current = null;
        if (event.defaultPrevented || target?.isConnected !== true || target.matches(":disabled")) {
            return;
        }

        event.preventDefault();
        target.focus();
    }

    return (
        <DialogPrimitive.Portal>
            <DialogOverlay />
            <DialogPrimitive.Content
                data-slot="dialog-content"
                onOpenAutoFocus={rememberOpener}
                onCloseAutoFocus={restoreFocus}
                className={cn(
                    "fixed top-[50%] left-[50%] z-50 grid grid-cols-1 wrap-anywhere max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-5 overflow-y-auto overscroll-contain rounded-xl border border-card-border bg-popover p-(--dialog-padding) [--dialog-padding:--spacing(6)] outline-none ease-out data-[state=closed]:animate-out data-[state=closed]:duration-150 data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-99 data-[state=open]:animate-in data-[state=open]:duration-300 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-98 sm:max-w-xl",
                    className,
                )}
                {...props}
            >
                {children}
                <DialogPrimitive.Close
                    data-slot="dialog-close"
                    className="absolute top-[calc(var(--dialog-padding)-0.125rem)] right-[calc(var(--dialog-padding)-0.375rem)] grid size-8 pointer-coarse:top-[calc(var(--dialog-padding)-0.5rem)] pointer-coarse:right-[calc(var(--dialog-padding)-0.75rem)] pointer-coarse:size-11 place-items-center rounded-md text-muted-foreground outline-none transition-[color,background-color,box-shadow,scale] hover:bg-accent hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring motion-safe:active:scale-99 [&_svg]:size-5"
                >
                    <XIcon aria-hidden="true" />
                    <span className="sr-only">Fechar</span>
                </DialogPrimitive.Close>
            </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
    );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="dialog-header"
            className={cn("flex flex-col gap-1 pr-8", className)}
            {...props}
        />
    );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
    return (
        <DialogPrimitive.Title
            data-slot="dialog-title"
            className={cn("text-xl font-semibold tracking-tight", className)}
            {...props}
        />
    );
}

function DialogDescription({
    className,
    ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
    return (
        <DialogPrimitive.Description
            data-slot="dialog-description"
            className={cn("text-sm text-muted-foreground [overflow-wrap:anywhere]", className)}
            {...props}
        />
    );
}

/** A button that closes the dialog it sits in, for a footer's Cancelar. */
function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
    return <DialogPrimitive.Close data-slot="dialog-close-action" {...props} />;
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle };
