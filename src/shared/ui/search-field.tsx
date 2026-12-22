import SearchIcon from "~icons/lucide/search";
import { cn } from "#/shared/ui/cn";

interface SearchFieldProps {
    /** Read by screen readers; the placeholder can say something shorter or more specific. */
    label: string;
    placeholder: string;
    value: string;
    onValueChange: (value: string) => void;
    className?: string;
}

/** The search box used above every searchable list. */
export function SearchField({
    label,
    placeholder,
    value,
    onValueChange,
    className,
}: SearchFieldProps) {
    return (
        <label
            className={cn(
                "flex h-10 w-full min-w-0 max-w-full items-center gap-2 rounded-xl border border-transparent bg-card px-3 text-muted-foreground transition-colors hover:border-input/40 focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-ring sm:w-72",
                className,
            )}
        >
            <SearchIcon className="size-5 shrink-0" aria-hidden="true" />
            <span className="sr-only">{label}</span>
            <input
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                spellCheck={false}
                value={value}
                onChange={(event) => onValueChange(event.target.value)}
                placeholder={placeholder}
                className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
            />
        </label>
    );
}
