import { buttonVariants } from "#/shared/ui/button";
import { cn } from "#/shared/ui/cn";

/** The quiet "back to the list" link above a pane's title. */
export const BACK_LINK_CLASS = cn(
    buttonVariants({ variant: "link", size: "text" }),
    "gap-1 justify-self-start text-meta text-muted-foreground no-underline hover:underline motion-safe:active:scale-99",
);
