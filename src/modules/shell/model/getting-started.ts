import type { Lesson } from "#/shared/ui/lesson-player";
export type ChecklistStepId = "lesson" | "account" | "install" | "pro";

export interface ClaudeLink {
    label: string;
    href: string;
}

export interface ChecklistStep {
    id: ChecklistStepId;
    title: string;
    description: string;
    /** Where the step is done on claude.ai; null when it happens here (the lesson). */
    link: ClaudeLink | null;
}

export const CHECKLIST_STEPS: ReadonlyArray<ChecklistStep> = [
    {
        id: "lesson",
        title: "Assistir à aula de boas-vindas",
        description: "Em 8 minutos, o passo a passo para deixar o seu editor pronto.",
        link: null,
    },
    {
        id: "account",
        title: "Criar conta no Claude",
        description: "Se ainda não tem, crie em claude.ai com seu e-mail.",
        link: { label: "Criar conta no Claude", href: "https://claude.ai/login" },
    },
    {
        id: "install",
        title: "Instalar o Claude no computador",
        description: "Baixe o app para Mac ou Windows.",
        link: { label: "Baixar o Claude", href: "https://claude.ai/download" },
    },
    {
        id: "pro",
        title: "Ativar o plano Pro",
        description: "O Editor Oculto precisa do Claude Pro para funcionar.",
        link: { label: "Ativar o plano Pro", href: "https://claude.ai/upgrade" },
    },
];

export const WELCOME_LESSON: Lesson = {
    eyebrow: "Aula 1",
    title: "Como instalar o Claude e ativar o Pro",
    durationLabel: "8 min",
    videoUrl: null,
};

/** Per person, so two people sharing a browser keep their own progress. */
export function toChecklistStorageKey(userId: string, stepId: ChecklistStepId): string {
    if (userId.trim().length === 0) {
        throw new Error("A checklist key needs the user's id");
    }

    return `editor-oculto:getting-started:${userId}:${stepId}`;
}
