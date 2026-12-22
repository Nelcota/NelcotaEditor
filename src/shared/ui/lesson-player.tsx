import PlayIcon from "~icons/lucide/play";
import { useState } from "react";
import type { ReactNode } from "react";

/** A recorded lesson; the video address stays null until the lesson is published. */
export interface Lesson {
    eyebrow: string;
    title: string;
    durationLabel: string | null;
    videoUrl: string | null;
}

const NOT_PUBLISHED_MESSAGE = "A aula ainda não foi publicada. Volte em breve.";

interface LessonPlayerProps {
    lesson: Lesson;
    /** Called once the lesson plays to the end. */
    onFinished?: () => void;
}

function LessonCaption({ lesson }: { lesson: Lesson }): ReactNode {
    const durationLabel = lesson.durationLabel;

    return (
        <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="grid gap-1">
                <span className="text-xs font-bold tracking-eyebrow text-primary-ink uppercase">
                    {lesson.eyebrow}
                </span>
                <span className="text-lg font-bold text-foreground">{lesson.title}</span>
            </div>
            {durationLabel !== null && (
                <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-muted-foreground tabular-nums">
                    {durationLabel}
                </span>
            )}
        </div>
    );
}

/** A lesson's cover with a big play button; it says so when the lesson is not published yet. */
export function LessonPlayer({ lesson, onFinished }: LessonPlayerProps): ReactNode {
    const [isPlaying, setIsPlaying] = useState(false);
    const [notice, setNotice] = useState("");
    const videoUrl = lesson.videoUrl;

    function startLesson(): void {
        if (videoUrl === null) {
            setNotice(NOT_PUBLISHED_MESSAGE);
            return;
        }

        setIsPlaying(true);
    }

    if (isPlaying === true && videoUrl !== null) {
        return (
            <video
                src={videoUrl}
                controls
                autoPlay
                playsInline
                onEnded={onFinished}
                className="aspect-video w-full rounded-2xl bg-stage"
            >
                <track kind="captions" />
            </video>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-2">
            <div className="@container/lesson flex min-w-0 flex-col gap-6 rounded-2xl border border-card-border bg-card px-2 pt-8 pb-4 sm:px-5 sm:aspect-video sm:pt-4">
                <div className="grid flex-1 place-items-center">
                    <button
                        type="button"
                        onClick={startLesson}
                        aria-label={`Assistir à aula: ${lesson.title}`}
                        className="grid aspect-square w-14 max-w-full place-items-center @3xs/lesson:w-21 rounded-full bg-primary-solid text-primary-foreground ring-6 @3xs/lesson:ring-12 ring-primary-solid/12 outline-none transition-[background-color,scale] hover:bg-primary-solid-hover focus-visible:ring-ring motion-safe:active:scale-99"
                    >
                        <PlayIcon
                            aria-hidden="true"
                            className="ms-1 size-8 fill-current *:fill-current"
                        />
                    </button>
                </div>
                <LessonCaption lesson={lesson} />
            </div>
            <p role="status" className="text-sm text-muted-foreground">
                {notice}
            </p>
        </div>
    );
}
