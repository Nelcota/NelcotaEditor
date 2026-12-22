import { RadioGroup } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "#/shared/ui/cn";

export interface SegmentOption<Value extends string> {
    value: Value;
    label: ReactNode;
    /** Spoken name when the label is not plain text. */
    ariaLabel?: string;
}

interface SegmentedControlProps<Value extends string> {
    label: string;
    value: Value;
    options: ReadonlyArray<SegmentOption<Value>>;
    onValueChange: (value: Value) => void;
    disabled?: boolean;
    className?: string;
}

/** A short choice shown all at once as bordered buttons, the picked one in lime; arrow keys move between them. */
export function SegmentedControl<Value extends string>({
    label,
    value,
    options,
    onValueChange,
    disabled = false,
    className,
}: SegmentedControlProps<Value>): ReactNode {
    return (
        <RadioGroup.Root
            aria-label={label}
            value={value}
            disabled={disabled}
            onValueChange={(selected) => {
                const option = options.find((candidate) => candidate.value === selected);

                if (option === undefined) {
                    return;
                }

                onValueChange(option.value);
            }}
            className={cn("flex min-w-0 max-w-full flex-wrap gap-2", className)}
        >
            {options.map((option) => (
                <RadioGroup.Item
                    key={option.value}
                    value={option.value}
                    aria-label={option.ariaLabel}
                    className="inline-flex min-h-10 min-w-12 max-w-full flex-auto items-center justify-center gap-1.5 rounded-xl border border-input bg-background px-3.5 py-1.5 text-sm leading-tight font-semibold text-balance text-foreground outline-none transition-[color,background-color,border-color,box-shadow,scale] hover:border-foreground/60 hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary-ink data-[state=checked]:bg-primary-solid data-[state=checked]:text-primary-foreground motion-safe:enabled:active:scale-99 sm:flex-none [&>svg]:size-4"
                >
                    <span className="min-w-0 text-balance wrap-anywhere">{option.label}</span>
                </RadioGroup.Item>
            ))}
        </RadioGroup.Root>
    );
}
