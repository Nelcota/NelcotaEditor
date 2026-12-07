import type { ReactNode } from "react";
import { cn } from "#/shared/ui/cn";

interface LessonStepProgressProps {
    /** Zero-based. */
    current: number;
    total: number;
}

export function LessonStepProgress({ current, total }: LessonStepProgressProps): ReactNode {
    return (
        <div className="grid gap-2">
            <p className="text-meta font-semibold text-muted-foreground tabular-nums">
                Passo {current + 1} de {total}
            </p>
            <div aria-hidden="true" className="grid grid-flow-col gap-1.5">
                {Array.from({ length: total }, (_, index) => (
                    <span
                        key={`step-${index + 1}`}
                        className={cn(
                            "h-1.5 rounded-full bg-muted motion-safe:transition-colors motion-safe:duration-200 motion-safe:ease-out",
                            index <= current && "bg-primary-solid",
                        )}
                    />
                ))}
            </div>
        </div>
    );
}
