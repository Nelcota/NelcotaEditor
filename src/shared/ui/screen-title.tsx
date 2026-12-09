import type { ReactNode } from "react";

interface ScreenTitleProps {
    /** The section the screen belongs to, shown small above the title. */
    eyebrow: string;
    title: string;
}

/** The eyebrow and h1 that open a screen; the parent grid spaces them with the lines below. */
export function ScreenTitle({ eyebrow, title }: ScreenTitleProps): ReactNode {
    return (
        <>
            <p className="text-xs font-bold tracking-eyebrow text-primary-ink uppercase">
                {eyebrow}
            </p>
            <h1 className="text-title font-extrabold tracking-title sm:text-4xl">{title}</h1>
        </>
    );
}
