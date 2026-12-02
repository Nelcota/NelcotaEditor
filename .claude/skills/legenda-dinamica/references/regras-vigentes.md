# Regras vigentes

Conjunto atual, já consolidado. Cada regra diz de onde veio: **referência** (medido no vídeo estudado), **pessoa** (pedido ou correção de quem encomendou o estilo) ou **critério da skill** (escolha de quem montou, ainda sem confirmação da pessoa). A origem detalhada está em `historico.md`.

## 1. Quadro

- Vídeo 1080×1920, 30 fps. A imagem ocupa uma faixa horizontal centrada, com preto em cima e embaixo. _(referência)_
- Todo texto fica dentro da faixa, sobre a imagem. Nada nos pretos. _(referência)_
- Altura da faixa: a que o bruto permitir sem perder nitidez. Na referência, 938 px; no vídeo validado, 608 px (16:9). _(critério da skill)_

## 2. Fala e cortes

- **Fala apertada.** Corte toda pausa. Meta: maior pausa medida em até ~0,15–0,2 s. Use detecção de fala, não só volume do áudio. _(pessoa: "tem muitas pausas muito grandes, precisa deixar mais dinâmico")_
- **Emendas próximas com L-cut.** A imagem corta rente à fala; o som de cada trecho continua até 0,10 s por baixo do trecho seguinte, para a emenda ficar colada sem comer o fim da palavra. _(pessoa: "podem ficar mais pertinho, aplicando um L-cut ou J-cut")_
- Não crie emenda para tirar menos de ~0,11 s: o pulo aparece e não rende tempo. _(critério da skill)_
- Repetição de fala e tentativa abandonada saem; fica a melhor tentativa. _(critério da skill, aceito na entrega)_
- **Corte seco com salto de enquadramento.** Em toda emenda a escala da imagem muda de uma vez (sem animação), entre 1,0 e 1,2, de modo que dois planos seguidos nunca tenham a mesma escala. _(referência: saltos de 10–20 %)_
- Em trecho contínuo longo, acrescente saltos nas viradas de frase para os planos ficarem em torno de 2 s (0,6–3,5 s). Os cortes seguem a fala, não a batida da música. _(referência)_
- Sem zoom animado, sem transição, sem B-roll, sem imagem de apoio, sem emoji. _(referência)_

## 3. Texto

- **Tudo o que é falado aparece na tela**, uma vez, na ordem. _(referência)_
- **Pontuação e caixa de frase.** Vírgula, ponto, dois-pontos e interrogação escritos; maiúscula só no início de frase e em nome próprio. _(pessoa: "pontuação, vírgula, essas coisas, não está sendo respeitado")_
- **Quebras na pontuação.** Trecho de legenda e linha de bloco terminam onde a frase respira; nunca junte o fim de uma frase com o começo da seguinte. _(pessoa)_
- Corrija erro de fala no texto ("quem saber" → "quem souber"); escreva marca e nome próprio do jeito certo. _(critério da skill)_
- Dois tipos de texto, que nunca aparecem ao mesmo tempo:
    - **Legenda corrida:** uma linha de 1 a 3 palavras, centro-baixo da faixa.
    - **Bloco de destaque:** 2 a 4 linhas com **uma** palavra-chave em negrito maior (pode ser um nome de duas palavras).
- Cerca de um bloco a cada 3–5 s de vídeo; o resto é legenda corrida. O negrito é a palavra que carrega a ideia da frase (o objeto, o verbo de virada, o número), não a primeira que aparecer. Evite o mesmo negrito em dois blocos seguidos. _(referência: 17 blocos em 46 s; critério da skill na escolha)_
- O texto sai de uma vez, no corte ou quando o próximo entra. Sem animação de saída. _(referência)_

## 4. Entradas

- **Sempre palavra por palavra.** Nenhum grupo de 2–3 palavras entra junto, nem em bloco nem em legenda corrida. Cada palavra aparece quando é falada (0–2 quadros antes). _(pessoa: "as entradas têm que ser palavra por palavra; tem algumas vezes entrando linha ainda")_
- **Mistura de blocos animados e secos**, cerca de 6 animados para 4 secos. _(pessoa: "Misto, como no vídeo"; referência: 10 e 7)_
    - Animado: blocos do começo e do meio, negrito longo ou dito devagar.
    - Seco (cada palavra aparece inteira em 1 quadro): fala rápida, frase curta de fechamento, trecho final. _(critério da skill)_
    - Dentro de um bloco, não misture os dois.
- **Animação é deslize com desfoque, desacelerando.** A palavra entra inteira, deslocada e desfocada, e assenta. Nunca "abrir" a palavra da esquerda para a direita por recorte. _(pessoa: "não é isso que eu quero… movimento de desfoque e movimento suave")_
- **Direção pela diagramação** _(pessoa pediu "de acordo com a melhor diagramação"; a tabela é critério da skill)_:

| Palavra                               | Vem de                |
| ------------------------------------- | --------------------- |
| Negrito em bloco encostado à esquerda | esquerda              |
| Negrito em bloco centrado embaixo     | direita               |
| Negrito sozinho fechando o bloco      | baixo                 |
| Regular em linha antes do negrito     | baixo                 |
| Regular em linha depois do negrito    | cima                  |
| Regular na mesma linha do negrito     | mesmo lado do negrito |

- A legenda corrida entra seca, palavra por palavra, no lugar (a linha já reserva o espaço e não se mexe).

## 5. Som

- Voz original, sem efeito sonoro. _(referência)_
- **Música viral instrumental, sem voz cantada**, do banco de músicas da pessoa. _(pessoa: "música viral do nosso banco"; "tem que ser mais instrumental, sem voz")_
- **A música segue o tema do vídeo.** Analise o assunto e o tom da fala e escolha o clima: mais motivacional, mais divertida, mais de suspense (e também história ou dica rápida). O passo a passo e as faixas estão em `musicas.md`. _(pessoa: "faça uma análise do tema e coloque uma música mais motivacional, uma mais divertida, outra mais de suspense")_
- Use as faixas que acompanham a skill (`assets/musicas/`), selecionadas do banco da pessoa. Outra faixa só se a pessoa pedir, e também instrumental.
- Uma música só por vídeo; diga à pessoa qual clima escolheu e por quê.
- Faixa contínua, pulando a introdução fraca; cerca de 17 LU abaixo da voz; fade de 0,3 s na entrada e 1,2 s no fim. _(nível aprovado pela pessoa no vídeo validado)_
- Se você não conseguir confirmar que a faixa não tem voz, diga isso e peça para a pessoa ouvir.

## 6. Fim do vídeo

- Termina seco, no fim da fala, sem tela final. A chamada para ação só existe se a pessoa falar; nesse caso leva o mesmo tratamento do resto. _(referência; no vídeo validado a fala tinha chamada)_
