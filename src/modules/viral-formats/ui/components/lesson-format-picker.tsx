import { useId } from "react";
import type { ReactNode } from "react";
import { VIRAL_FORMATS } from "#/modules/viral-formats/model/viral-formats";
import type { ViralFormat } from "#/modules/viral-formats/model/viral-formats";

interface LessonFormatPickerProps {
    selected: ViralFormat;
    onSelect: (format: ViralFormat) => void;
}

/** The formats as pills; a radio group underneath, so the arrow keys move between them. */
export function LessonFormatPicker({ selected, onSelect }: LessonFormatPickerProps): ReactNode {
    const groupId = useId();

    return (
        <fieldset className="min-w-0">
            <legend className="sr-only">Formato da aula</legend>
            <div className="flex flex-wrap gap-1.5">
                {VIRAL_FORMATS.map((format) => (
                    <label
                        key={format.id}
                        htmlFor={`${groupId}-${format.id}`}
                        className="flex min-h-10 items-center rounded-full border border-card-border px-4 text-sm font-semibold text-muted-foreground hover:text-foreground has-checked:border-primary-solid has-checked:bg-primary-solid has-checked:text-primary-foreground has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring motion-safe:active:scale-99"
                    >
                        <input
                            id={`${groupId}-${format.id}`}
                            type="radio"
                            name={groupId}
                            checked={format.id === selected.id}
                            onChange={() => onSelect(format)}
                            className="sr-only"
                        />
                        {format.name}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
