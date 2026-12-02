# Receitas e identidade (Ranking V2)

Quadro de 1080×1920 px, 30 fps. Todas as posições estão em pixels desse quadro. O `scripts/gerar.py` já
implementa tudo que está aqui; este arquivo serve para conferir e para adaptar.

Rótulos: **medido** (na referência), **aprovado** (valor do vídeo aprovado), **zona segura** (posição mudada
em 26/11/2026 para caber na zona segura do Instagram; conferida em quadros, ainda não aprovada num vídeo).

## Zona segura

Nada acima de y=250 (barra do Reels), nada abaixo de y=1500 (perfil, legenda do post, áudio) e, para y>1050,
nada fora de x=160 a x=920 (ícones à direita). A pilha de baixo é montada de baixo para cima: a tarja da
headline encosta em y=1500, o card fica 30 px acima dela e a legenda fica na altura do centro do card. Por
isso card e legenda sobem ou descem alguns pixels conforme a altura da tarja.

## Camadas, de trás para a frente

| Ordem | Camada                              | Quando                                    |
| ----- | ----------------------------------- | ----------------------------------------- |
| 1     | Vídeo da fala montada               | o tempo todo                              |
| 3     | Grade: selos numerados e miniaturas | do quadro 0 até o início da chamada final |
| 4     | Headline, depois chamada final      | headline até a chamada; chamada no fim    |
| 5     | Card                                | do nome dito até a palavra-número         |
| 6     | Legenda                             | sobre tudo                                |
| —     | Trilha                              | o tempo todo, baixa                       |

## REC-01 — Grade fixa

Estática, sem entrada. Casas vazias mostram só o selo com o número.

| Propriedade      | Até 5 casas (aprovado)                                             | 6 a 10 casas (medido na referência)            |
| ---------------- | ------------------------------------------------------------------ | ---------------------------------------------- |
| Selo             | 73×73, **branco**, contorno preto 4, cantos 14, número preto 44 px | igual                                          |
| Linhas           | 1 linha, selo em y=270 (zona segura)                               | 2 linhas, selos em y=270 e y=462 (zona segura) |
| Colunas (centro) | espaçamento 172, centradas em 540: 196, 368, 540, 712, 884         | 194, 368, 540, 712, 870                        |
| Miniatura        | 124×124, cantos 22, em y=357 (14 px abaixo do selo)                | 80×80, cantos 16, em y=358 e y=551             |

A miniatura fica **embaixo** do número. A grade fica sobre o fundo real, sem painel.

## REC-02 — Card (pop)

`t=0` é o instante em que o nome começa a ser dito.

| Propriedade   | Valor                                                                                                                                             | Origem                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Tamanho final | 218×218, cantos 40                                                                                                                                | medido (10 ocorrências, ±2 px) |
| Posição       | fixa, centrado em x=540, 30 px acima da tarja da headline (topo perto de y=1076 com headline de 2 linhas). Na referência o centro era (540, 1285) | zona segura                    |
| Escala        | 67% → 83% → 100% nos 3 primeiros quadros, passos iguais, sem passar do tamanho                                                                    | medido                         |
| Implementação | escala de 0,667 a 1 linear em 2/30 s, a partir do quadro de entrada                                                                               | aprovado                       |
| Opacidade     | cheia desde o primeiro quadro, sem fade                                                                                                           | medido                         |
| Blur / rastro | ausente                                                                                                                                           | observado                      |
| Permanência   | parado até a palavra-número (0,4 a 7,7 s)                                                                                                         | medido / aprovado              |
| Saída         | corte seco, 1 quadro                                                                                                                              | medido                         |

Relação a manter: o card ocupa o lugar da legenda e tem cerca de 1,8 a 2,7 vezes o lado da miniatura.

## REC-03 — Imagem cai na casa

No quadro em que o card some, a miniatura já está na casa em tamanho final. Mesma imagem do card. Sem
animação. Coincide com a volta da legenda no número.

## REC-04 — Legenda

| Propriedade      | Valor                                                                                                          | Origem                         |
| ---------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Linha            | 1 linha, centralizada, na altura do centro do card (top perto de y=1145, altura 80)                            | zona segura                    |
| Fonte            | Classic do Instagram (San Francisco Bold), até 64 px; encolhe sozinha se a legenda mais longa passar de 760 px | pedido da cliente (26/11/2026) |
| Cor              | branca, sem caixa, sombra suave escura                                                                         | medido                         |
| Tamanho do bloco | 1 a 4 palavras, até 22 caracteres; quebra em ponto, vírgula ou pausa > 0,5 s                                   | aprovado                       |
| Troca            | seca; cada bloco fica até o próximo começar                                                                    | medido                         |
| Duração mínima   | 0,4 s                                                                                                          | aprovado                       |
| Variante "sobe"  | 104 px acima do topo do card quando a pessoa fala com o card na tela                                           | aprovado (relação)             |

## REC-05 — Headline fixa

Texto **branco com traçado preto, sem forma atrás**. Classic, duas linhas centralizadas, 62 px no máximo; o
gerador mede o texto e reduz a fonte até caber em 760 px (x de 160 a 920). A base do bloco encosta em y=1500.
Estática. Sai em corte seco quando começa a chamada final, junto com a grade.

Traçado: `-webkit-text-stroke` de 10 px com `paint-order: stroke fill`, o que deixa 5 px de contorno por fora
da letra sem comer o branco. Sem sombra. Para o tratamento antigo (tarja amarela com texto preto), ponha
`"lettering": "tarja"` no `projeto.json`.

## REC-06 — Chamada final

Entra em corte seco na palavra em que a pessoa manda agir ("comentar"). Bloco centralizado com a base em
y=1500: palavra-chave entre colchetes, branca com traçado preto, Classic, até 104 px; embaixo, linha pequena no mesmo
tratamento, de até 40 px.
As duas linhas encolhem sozinhas para caber em 760 px. Sombra suave.
Fica parada até o fim. A legenda branca continua trocando acima dela.

## Cortes da fala

`scripts/cortar.py` tira os respiros de dentro de cada trecho, encosta as pontas de cada trecho na voz e emenda
um trecho no outro com a voz sobreposta (L-cut). É o mesmo script das outras skills do pacote.

| Opção          | Padrão | Para quê                                                                                                            |
| -------------- | ------ | ------------------------------------------------------------------------------------------------------------------- |
| `--respiros`   | 0,25 s | Silêncio acima disso é cortado. `0` desliga                                                                         |
| `--antes`      | 0,05 s | Silêncio que sobra antes de cada fala                                                                               |
| `--depois`     | 0,06 s | Silêncio que sobra depois do fim da cauda de cada fala                                                              |
| `--cauda`      | 0,35 s | Até quanto tempo o script segue o fim baixo de uma palavra até o som morrer. Não reduza                             |
| `--sobrepor`   | 0,1 s  | Máximo que o áudio de um trecho fica por cima do seguinte. O script reduz sozinho para caber no silêncio das pontas |
| `--emenda`     | `l`    | `l` = L-cut (a imagem troca quando a voz nova começa). `j` = J-cut                                                  |
| `--ruido`      | −32 dB | Teto do que pode contar como silêncio                                                                               |
| `--velocidade` | 1      | Só se a pessoa pedir; acelera tudo por igual                                                                        |
| `--lufs`       | −14    | Volume final da voz. `0` não normaliza                                                                              |

`trechos.json` é `[["nome", inicio, fim], ...]` em tempos do bruto, na ordem final. Separe a fala de quem
pergunta e a de quem responde em trechos diferentes, mesmo quando estão no mesmo take. Marque com sobra
(−0,15 s no começo, +0,4 s no fim, dentro do silêncio): o script nunca corta além do que foi marcado.

Saída: 1080×1920, 30 fps, e `<saida>_mapa.json` (bruto → edição). No mapa, `ed_ini`/`ed_fim` são onde a voz de
cada pedaço começa e acaba e `imagem_ini` é onde a imagem do trecho entra. Use o `ed_ini` do trecho do nome
para `card_entra`; a palavra-número vem da transcrição da montagem.

O relatório lista cada emenda com o silêncio que sobrou de cada lado. "ATENÇÃO" quer dizer que o trecho acaba
antes de o som da última palavra morrer, ou começa em cima da fala: alargue o trecho e rode de novo.

## Trilha

Um arquivo de áudio do início ao fim, volume 0,14, fade de entrada 0,3 s e de saída 1,2 s. Corte o arquivo no
tamanho do vídeo.

## Identidade

| Item                     | Padrão                                                                                          | Pode mudar?                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Selos dos números        | branco `#ffffff`, contorno e número pretos                                                      | sim, em `cor_numeros`                                                      |
| Headline e chamada       | letra branca, traçado preto de 10 px, sem forma                                                 | `tracado_px`; `lettering: tarja` volta ao amarelo                          |
| Legenda                  | branca                                                                                          | não: precisa ficar discreta                                                |
| Fonte de todos os textos | Classic do Instagram = San Francisco Bold (`SF-Pro-Display-Bold.otf`); sem o arquivo, Inter 700 | só se a pessoa pedir; `fontes.titulo` e `fontes.legenda` no `projeto.json` |

## `projeto.json`

Veja o exemplo comentado por nome de campo em `assets/projeto.exemplo.json`.

| Campo                                    | O que é                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------ |
| `palavras`                               | transcrição da **montagem**: `[[inicio, fim, "palavra"], ...]`                             |
| `saida`, `video`                         | onde gravar o `index.html` e o caminho do vídeo visto a partir dele                        |
| `duracao`                                | duração da montagem em segundos                                                            |
| `casas`                                  | número de posições do ranking                                                              |
| `fim_grade`                              | tempo em que começa a chamada final (grade e headline somem); sem o campo, ficam até o fim |
| `rodadas`                                | por item: `card_entra` (nome dito), `numero` (palavra-número), `casa`, `imagem`, `rotulo`  |
| `sem_legenda`                            | intervalos da voz de quem pergunta dizendo o nome dos itens                                |
| `trocas_palavra`                         | correções palavra a palavra (`"5º": "Quinto"`)                                             |
| `trocas_frase`                           | pares com o mesmo número de palavras; `_` apaga uma palavra                                |
| `headline`                               | lista com as duas linhas                                                                   |
| `cta`                                    | `palavra_gatilho` (ou `tempo`), `grande`, `pequeno`                                        |
| `trilha`                                 | `arquivo` e `volume`; `null` para sem trilha                                               |
| `fontes`                                 | `fontes.titulo` (padrão: a Classic) e, se for diferente, `fontes.legenda`                  |
| `cor_numeros`, `lettering`, `tracado_px` | cor dos selos (padrão branco), `contorno` ou `tarja`, largura do traçado (padrão 10)       |

As pontuações da transcrição mudam a cada vez que ela é refeita; se o gerador disser "não achei na
transcrição", ajuste o texto de origem do par em `trocas_frase`.
