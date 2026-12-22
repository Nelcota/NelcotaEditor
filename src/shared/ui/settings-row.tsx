import type { ReactNode } from "react";
import { cn } from "#/shared/ui/cn";

interface SettingsRowProps {
    /** The setting's name, or a richer leading block (the profile row's photo and name). */
    label: ReactNode;
    description?: ReactNode;
    /** Shown before the label: a mascot or an icon. */
    art?: ReactNode;
    /** The control or value on the trailing side. */
    children?: ReactNode;
    /** The label's id, so a control can point at it with aria-labelledby. */
    labelId?: string;
    className?: string;
}

/**
 * One line of a settings group: the name and its line on the leading side, the control trailing.
 * On narrow screens the control wraps under the name instead of squeezing it.
 */
export function SettingsRow({
    label,
    description,
    art,
    children,
    labelId,
    className,
}: SettingsRowProps): ReactNode {
    return (
        <div
            className={cn(
                "flex min-h-20 flex-wrap items-center gap-x-4 gap-y-3 px-3 py-4 @sm/settings:px-5 @lg/settings:gap-x-6 @lg/settings:px-6",
                className,
            )}
        >
            <div className="flex min-w-0 max-w-full flex-[1_1_12rem] flex-wrap items-center gap-4">
                {art}
                <div className="grid min-w-0 flex-[1_1_8rem] grid-cols-1 gap-1">
                    <span id={labelId} className="text-base font-semibold">
                        {label}
                    </span>
                    {description !== undefined && (
                        <span className="text-sm text-muted-foreground">{description}</span>
                    )}
                </div>
            </div>
            {children !== undefined && (
                <div className="flex min-w-0 max-w-full flex-wrap items-center">{children}</div>
            )}
        </div>
    );
}
