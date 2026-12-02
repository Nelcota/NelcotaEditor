import type { ViralFormatId } from "#/modules/viral-formats/model/viral-formats";

export const FORMAT_RECORDING_LESSONS: Readonly<Record<ViralFormatId, ReadonlyArray<string>>> = {
    "split-screen": [
        "Grave na vertical, com a câmera na altura dos olhos. Enquadre a cabeça e os ombros para o recorte na metade de baixo.",
        "Comente cada vídeo ou print no momento em que ele deve aparecer. Deixe os arquivos de apoio separados, na ordem da fala.",
        "Grave a abertura e o encerramento olhando para a lente. Envie o bruto e os materiais que devem aparecer na parte de cima.",
    ],
    ranking: [
        "Defina o tema, os itens e suas posições antes de gravar. Conte do último lugar ao primeiro para guardar o resultado para o final.",
        "Diga o nome de cada item e depois a posição. Use uma frase curta para explicar por que ele ficou ali.",
        "Mantenha a câmera parada e deixe espaço acima da cabeça para o placar. Separe as imagens dos itens em arquivos identificados.",
    ],
    "this-or-that": [
        "Diga a pergunta e as duas respostas possíveis no início. Escolha rótulos curtos, como bom e ruim.",
        "Apresente um caso por vez. Fale o nome, diga a qual lado ele pertence e explique o motivo antes de passar ao próximo.",
        "Deixe espaço ao lado dos ombros para as marcações. Se citar um produto ou um aplicativo, separe uma foto ou um print dele.",
    ],
    generic: [
        "Abra com a promessa do vídeo em uma frase. Divida a explicação em passos curtos e diga cada exemplo pelo nome.",
        "Deixe espaço acima da cabeça e mantenha o rosto no quadro ao gesticular. Grave com iluminação constante para permitir cortes mais fechados.",
        "Separe os vídeos ou prints que ilustram sua fala. Ao repetir uma frase, recomece do início para a edição aproveitar o melhor trecho.",
    ],
    "dynamic-captions": [
        "Grave com a câmera firme, os olhos próximos ao centro e alguma folga ao redor do rosto. A edição vai usar uma faixa horizontal.",
        "Fale em frases curtas, com pausas naturais entre as ideias. Se tropeçar numa palavra, recomece a frase inteira.",
        "Use um microfone próximo e envie o bruto com a sua voz limpa, sem música nem texto gravado na imagem.",
    ],
    yap: [
        "Comece pela pergunta ou afirmação que dá assunto ao vídeo. Fale direto para a câmera, como numa conversa com uma pessoa.",
        "Separe ideias, exemplos e números em frases curtas. Diga claramente as palavras que merecem aparecer em destaque.",
        "Deixe espaço acima da cabeça e mantenha as mãos no quadro. Grave o fechamento com uma ação clara para quem está assistindo.",
    ],
};
