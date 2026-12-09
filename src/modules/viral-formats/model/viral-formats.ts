import type { EditFormat } from "#/modules/viral-formats/model/edit-status";

export type ViralFormatId = Exclude<EditFormat, "hacking">;

export const FORMAT_EXAMPLE_WIDTH = 720;
export const FORMAT_EXAMPLE_HEIGHT = 1280;
export const FORMAT_COVER_WIDTH = 270;
export const FORMAT_COVER_HEIGHT = 480;

/** Free formats are open to everyone; each month a new one arrives for subscribers only. */
export type FormatAccess = "free" | "subscriber";

/** A finished edit in the format, played in its dialog. */
export interface FormatExample {
    videoUrl: string;
    posterUrl: string;
    /** The poster at 270 by 480, for the small covers of the format lists. */
    coverUrl: string;
    /** WebVTT captions of what is said, in Portuguese. */
    captionsUrl: string;
}

export interface ViralFormat {
    id: ViralFormatId;
    access: FormatAccess;
    name: string;
    tagline: string;
    description: string;
    highlights: ReadonlyArray<string>;
    example?: FormatExample;
}

export const VIRAL_FORMATS: ReadonlyArray<ViralFormat> = [
    {
        id: "split-screen",
        access: "free",
        name: "Tela dividida",
        tagline: "Conteúdo em cima, você embaixo.",
        description:
            "Os prints, produtos ou vídeos de apoio aparecem na metade de cima enquanto você fala na de baixo.",
        highlights: [
            "Ideal para reagir a prints, vídeos e resultados",
            "Corte automático das pausas e respiros",
            "Legenda dinâmica palavra por palavra",
        ],
        example: {
            videoUrl: "/api/viral-formats/split-screen-example.mp4",
            posterUrl: "/viral-formats/split-screen-example-poster.webp",
            coverUrl: "/viral-formats/split-screen-example-poster-small.webp",
            captionsUrl: "/viral-formats/split-screen-example.vtt",
        },
    },
    {
        id: "ranking",
        access: "free",
        name: "Ranking",
        tagline: "Top 5, top 10, do pior ao melhor.",
        description:
            "Uma contagem visual que vai revelando posição por posição. Faz a pessoa assistir até o final para descobrir o número 1.",
        highlights: [
            "Lista numerada que aparece no ritmo da sua fala",
            "Destaque no item que você está falando",
            "Bom para listas, dicas e comparativos",
        ],
        example: {
            videoUrl: "/api/viral-formats/hacking-example.mp4",
            posterUrl: "/viral-formats/ranking-example-poster.webp",
            coverUrl: "/viral-formats/ranking-example-poster-small.webp",
            captionsUrl: "/viral-formats/hacking-example.vtt",
        },
    },
    {
        id: "this-or-that",
        access: "free",
        name: "Contraste",
        tagline: "Compare opções com marcações de bom e ruim.",
        description:
            "Você apresenta as opções em tela cheia, e a edição destaca sua avaliação enquanto você fala de cada uma.",
        highlights: [
            "Tema da comparação no topo do vídeo",
            "Marcações de bom e ruim com o nome da opção em destaque",
            "Bom para comparar produtos, hábitos e estratégias",
        ],
        example: {
            videoUrl: "/api/viral-formats/contrast-example.mp4",
            posterUrl: "/viral-formats/contrast-example-poster.webp",
            coverUrl: "/viral-formats/contrast-example-poster-small.webp",
            captionsUrl: "/viral-formats/contrast-example.vtt",
        },
    },
    {
        id: "generic",
        access: "free",
        name: "Dinâmico gamificado",
        tagline: "Cortes rápidos e efeitos no ritmo da fala.",
        description:
            "Você fala para a câmera enquanto cortes, textos e efeitos destacam as partes mais importantes.",
        highlights: [
            "Palavras-chave em destaque na legenda",
            "Ícones e efeitos sonoros pontuam a fala",
            "Mudanças de enquadramento nos momentos de ênfase",
        ],
        example: {
            videoUrl: "/api/viral-formats/dynamic-gamified-example.mp4",
            posterUrl: "/viral-formats/dynamic-gamified-example-poster.webp",
            coverUrl: "/viral-formats/dynamic-gamified-example-poster-small.webp",
            captionsUrl: "/viral-formats/dynamic-gamified-example.vtt",
        },
    },
    {
        id: "dynamic-captions",
        access: "free",
        name: "Legenda Dinâmica",
        tagline: "Faixa horizontal com legendas no ritmo da fala.",
        description:
            "A imagem fica numa faixa horizontal no centro do vídeo vertical. As legendas brancas acompanham a fala e destacam palavras importantes.",
        highlights: [
            "Legenda sincronizada palavra por palavra",
            "Cortes secos com mudanças de enquadramento",
            "Trilha instrumental baixa para preservar a voz",
        ],
        example: {
            videoUrl: "/api/viral-formats/dynamic-captions-example.mp4",
            posterUrl: "/viral-formats/dynamic-captions-gallery-poster.webp",
            coverUrl: "/viral-formats/dynamic-captions-gallery-poster-small.webp",
            captionsUrl: "/viral-formats/dynamic-captions-example.vtt",
        },
    },
    {
        id: "yap",
        access: "free",
        name: "Yap",
        tagline: "Fala direta com textos animados e mudanças de enquadramento.",
        description:
            "Você fala direto para a câmera, enquanto cortes, legendas e elementos gráficos acompanham a conversa.",
        highlights: [
            "Palavras e frases em destaque na tela",
            "Cortes e mudanças de enquadramento no ritmo da fala",
            "Ícones e efeitos sonoros pontuam a explicação",
        ],
        example: {
            videoUrl: "/api/viral-formats/yap-example.mp4",
            posterUrl: "/viral-formats/yap-example-poster.webp",
            coverUrl: "/viral-formats/yap-example-poster-small.webp",
            captionsUrl: "/viral-formats/yap-example.vtt",
        },
    },
];
