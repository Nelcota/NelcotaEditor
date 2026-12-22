import ScissorsIcon from "~icons/lucide/scissors";
import UploadIcon from "~icons/lucide/upload";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { readSwitchState } from "#/modules/app-switches/model/app-switch";
import { appSwitchStatesQueryOptions } from "#/modules/app-switches/model/app-switch-queries";
import { FEATURE_TURNED_OFF_MESSAGES } from "#/modules/app-switches/model/feature-turned-off-error";
import type { Preferences } from "#/modules/preferences/model/preferences";
import { preferencesQueryOptions } from "#/modules/preferences/model/preferences-queries";
import type { ClipLength } from "#/modules/video-records/model/clip-length";
import { hasUsableSource } from "#/modules/videos/model/video-source";
import type { VideoSource } from "#/modules/videos/model/video-source";
import { describeYoutubeLinkProblem } from "#/modules/videos/model/youtube-url";
import { ClipCountPicker } from "#/modules/videos/ui/components/clip-count-picker";
import { ClipLengthPicker } from "#/modules/videos/ui/components/clip-length-picker";
import { useIsLinkBlocked } from "#/modules/videos/ui/hooks/use-is-link-blocked";
import { useVideoSubmission } from "#/modules/videos/ui/hooks/use-video-submission";
import { Button } from "#/shared/ui/button";
import { DialogClose } from "#/shared/ui/dialog";
import { focusWhenShown } from "#/shared/ui/focus-when-shown";
import { validateOnBlur } from "#/shared/ui/form-validation-logic";
import { pluralize } from "#/shared/ui/pluralize";
import { Skeleton } from "#/shared/ui/skeleton";
import { StepDialogFrame } from "#/shared/ui/step-dialog-frame";
import { toErrorMessage } from "#/shared/ui/to-error-message";

const MISSING_LINK_MESSAGE = "Cole o link de um vídeo do YouTube.";
const BLOCKED_LINK_MESSAGE = "O YouTube não deixa usar esse vídeo. Tente outro link.";
const FALLBACK_ERROR_MESSAGE = "Não foi possível adicionar o vídeo. Tente de novo.";
const PREFERENCES_FAILED_MESSAGE =
    "Não foi possível carregar suas preferências de corte. Recarregue a página e tente de novo.";

const LENGTH_PHRASES: Readonly<Record<ClipLength, string>> = {
    short: "de cerca de 30 segundos",
    minute: "de cerca de 1 minuto",
    free: "do tamanho que cada trecho pedir",
};

interface ProblemInput {
    text: string;
    hasCheckedLink: boolean;
    isLinkBlocked: boolean;
}

/** Wait until the field loses focus or the person tries to send the link. */
function describeProblem({ text, hasCheckedLink, isLinkBlocked }: ProblemInput): string | null {
    if (isLinkBlocked === true) {
        return BLOCKED_LINK_MESSAGE;
    }

    if (hasCheckedLink === false) {
        return null;
    }

    if (text.trim().length === 0) {
        return MISSING_LINK_MESSAGE;
    }

    return describeYoutubeLinkProblem(text);
}

function describeOrder(clipCount: number, clipLength: ClipLength): string {
    return `Você vai receber ${clipCount} ${pluralize(clipCount, "corte", "cortes")} ${LENGTH_PHRASES[clipLength]}, com legenda.`;
}

function UploadFileLink(): ReactNode {
    return (
        <Button asChild variant="secondary" size="lg" className="max-sm:flex-1">
            <Link to="/videos" search={{ newVideo: true }}>
                <UploadIcon aria-hidden="true" />
                Enviar arquivo
            </Link>
        </Button>
    );
}

interface MakerFrameProps {
    footer: ReactNode;
    children: ReactNode;
}

/** The single-step dialog frame every state of the maker shares, so only its body changes. */
function MakerFrame({ footer, children }: MakerFrameProps): ReactNode {
    return (
        <StepDialogFrame
            kind="dialog"
            rail={null}
            progress={null}
            title="Gerar cortes"
            description="Cole o link de um vídeo longo. O Editor escolhe os melhores trechos."
            footer={footer}
        >
            {children}
        </StepDialogFrame>
    );
}

function CloseButton(): ReactNode {
    return (
        <DialogClose>
            <Button variant="ghost" size="lg" className="ms-auto">
                Fechar
            </Button>
        </DialogClose>
    );
}

/** In place of the form while links are paused: the full form still takes a file. */
function PausedLinkNotice(): ReactNode {
    return (
        <MakerFrame footer={<UploadFileLink />}>
            <p className="text-muted-foreground">{FEATURE_TURNED_OFF_MESSAGES["youtube-links"]}</p>
        </MakerFrame>
    );
}

interface LinkFieldProps {
    id: string;
    value: string;
    problem: string | null;
    isBusy: boolean;
    onChange: (text: string) => void;
    onBlur: () => void;
}

function LinkField({ id, value, problem, isBusy, onChange, onBlur }: LinkFieldProps): ReactNode {
    return (
        <div className="grid gap-1.5">
            <label htmlFor={`${id}-input`} className="text-sm font-medium">
                Link do vídeo no YouTube
            </label>
            <div className="flex h-11 items-center gap-3 rounded-xl border border-input bg-background px-4 transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-4 focus-within:ring-ring/30">
                <ScissorsIcon
                    aria-hidden="true"
                    className="size-5 shrink-0 text-muted-foreground"
                />
                <input
                    ref={focusWhenShown}
                    id={`${id}-input`}
                    type="url"
                    inputMode="url"
                    autoComplete="off"
                    spellCheck={false}
                    autoCapitalize="none"
                    enterKeyHint="send"
                    placeholder="youtube.com/watch?v=…"
                    value={value}
                    disabled={isBusy}
                    aria-invalid={problem !== null}
                    aria-describedby={id}
                    onBlur={validateOnBlur(onBlur)}
                    onChange={(event) => onChange(event.target.value)}
                    className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                />
            </div>
            <p id={id} role="status" className="min-h-5 text-sm text-destructive">
                {problem}
            </p>
        </div>
    );
}

/** The card itself, once the saved preferences are known: they are the starting choices. */
function ClipMakerForm({ preferences }: { preferences: Preferences }): ReactNode {
    const problemId = useId();
    const formId = useId();
    const [text, setText] = useState("");
    const [clipCount, setClipCount] = useState(preferences.defaultClipCount);
    const [clipLength, setClipLength] = useState(preferences.defaultClipLength);
    const [hasCheckedLink, setHasCheckedLink] = useState(false);
    const source: VideoSource = { kind: "link", text };
    const isLinkBlocked = useIsLinkBlocked(source);
    const { submission, submitVideo } = useVideoSubmission();
    const isBusy = submission.isPending;
    const isReady = hasUsableSource(source) === true && isLinkBlocked === false;
    let problem = describeProblem({ text, hasCheckedLink, isLinkBlocked });

    if (submission.isError === true) {
        problem = toErrorMessage(submission.error, FALLBACK_ERROR_MESSAGE);
    }

    const submit = (event: FormEvent<HTMLFormElement>): void => {
        event.preventDefault();
        setHasCheckedLink(true);

        if (isBusy === true) {
            return;
        }

        if (isReady === false) {
            document.getElementById(`${problemId}-input`)?.focus();
            return;
        }

        submitVideo({
            source,
            clipCount,
            clipLength,
            title: "",
            language: preferences.transcriptionLanguage,
        });
    };

    const footer = (
        <>
            <UploadFileLink />
            <Button
                type="submit"
                form={formId}
                size="lg"
                className="ms-auto max-sm:flex-1"
                disabled={isBusy}
                aria-busy={isBusy}
            >
                <ScissorsIcon aria-hidden="true" />
                Gerar cortes
            </Button>
        </>
    );

    return (
        <MakerFrame footer={footer}>
            <form
                method="post"
                id={formId}
                noValidate
                onSubmit={submit}
                className="grid grid-cols-1 gap-5"
            >
                <LinkField
                    id={problemId}
                    value={text}
                    problem={problem}
                    isBusy={isBusy}
                    onBlur={() => setHasCheckedLink(true)}
                    onChange={(next) => {
                        submission.reset();
                        setText(next);
                    }}
                />
                <div className="grid grid-cols-1 items-start gap-5 @lg/fields:grid-cols-2">
                    <ClipCountPicker value={clipCount} onValueChange={setClipCount} />
                    <ClipLengthPicker value={clipLength} onValueChange={setClipLength} />
                </div>
                <p aria-live="polite" className="text-muted-foreground">
                    {describeOrder(clipCount, clipLength)}
                </p>
            </form>
        </MakerFrame>
    );
}

function ClipMakerWithPreferences(): ReactNode {
    const preferencesQuery = useQuery(preferencesQueryOptions());
    const preferences = preferencesQuery.data;

    if (preferencesQuery.isError === true) {
        return (
            <MakerFrame footer={<CloseButton />}>
                <p role="alert" className="text-destructive">
                    {PREFERENCES_FAILED_MESSAGE}
                </p>
            </MakerFrame>
        );
    }

    if (preferences === undefined) {
        return (
            <MakerFrame footer={<Skeleton className="ms-auto h-11 w-40 rounded-xl" />}>
                <Skeleton className="h-56 w-full rounded-2xl" />
            </MakerFrame>
        );
    }

    return <ClipMakerForm preferences={preferences} />;
}

/**
 * Meus cortes' main action, as the body of its dialog: paste a link, pick how many cuts and how
 * long, and send. The choices start from the saved preferences; a file or a title go through the
 * full form.
 */
export function ClipMaker(): ReactNode {
    const { data: switches } = useQuery(appSwitchStatesQueryOptions());

    if (readSwitchState(switches, "youtube-links") === false) {
        return <PausedLinkNotice />;
    }

    return <ClipMakerWithPreferences />;
}
