# Receitas

Todas estão implementadas em `assets/modelo/index.html` (HyperFrames + GSAP, 1080×1920, 30 fps). Um quadro = 1/30 s. "Medido" = medido na referência; "escolhido" = valor adotado para reproduzir.

## Como o modelo está organizado

- `#cam` > `#base`: o vídeo já cortado (`assets/base.mp4`), com o som da fala.
- `#tarja`, `#btnL`, `#btnR`: os três elementos fixos. O texto fica no filho `-in`.
- `#ilu1` … `#iluN`: uma ilustração por caso; quem anima é o filho `.ilu-in`.
- `#cartao`: cartão final.
- Tags `<audio>`: efeitos sonoros.
- No `<script>`, o bloco **CONFIGURAÇÃO DO VÍDEO** (`CASOS` e `FIM`) é o único trecho de código a editar.

Para um vídeo novo, ajuste em conjunto:

1. `data-duration` do `#root`, do `#base` e da `#tarja` = duração da base.
2. `data-duration` de `#btnL`/`#btnR` = tempo do corte final (`FIM.corte`), ou a duração total se `FIM = null`.
3. Cada `#iluN`: `data-start` = `entra`; `data-duration` = `voo + 0,6 − entra`.
4. `#cartao`: `data-start` = `FIM.cartao`; `data-duration` = fim do vídeo − `FIM.cartao`.
5. `CASOS`, `PLANOS` e `FIM` no script, com os mesmos tempos.
6. Tags de áudio (tabela em REC-09).

## REC-01 — Interface fixa (tarja e botões)

- Sem animação de entrada, 100% opacos, por cima do vídeo, do quadro 0.
- **Vigente:** caixas justas ao texto, cantos de 13 px, folga interna 10 px em cima, 28 px nos lados e 12 px embaixo; letra de 72 px. A tarja fica centrada na faixa y 244–396; os botões ficam centrados nos pontos (280, 1098) e (800, 1098).
- Referência (medido): tarja 856×152 px em x 112–968, y 244–396; botões 376×204 px em x 94–470 e x 611–987, y 996–1200.
- Os centros dos botões são o destino do voo: se mudar a posição dos botões, mude `ESQ` e `DIR` no script (deslocamento a partir do centro da ilustração, que é (540, 1495)).

## REC-02 — Ilustração do caso

- Caixa de 440×350 px em x 320–760, y 1320–1670. SVG com `viewBox="0 0 440 350"`.
- Adesivo: desenhe as formas num `<g id="gN">` usando `class="st"` e desenhe o grupo duas vezes: `<use href="#gN" style="--s: #fff; --sw: 15" />` (borda branca) e `<use href="#gN" />` (contorno escuro de 3,5 px). Os textos vão depois, com `class="tx"`.
- Etiqueta principal: retângulo de ~56 px de altura com cantos de 16 px e texto de 21–22 px em maiúsculas.
- Resposta dupla: duas cópias do miolo (`#iluNa-in` e `#iluNb-in`) sobre o mesmo desenho definido uma vez em `<defs>`, como no caso 4 do modelo.

## REC-02b — Imagem real: logo, ícone ou print (REG-11)

- Vale para tudo que tem logo ou cara oficial (empresa, app, marca, rede social, site, produto, tela de aplicativo). Para essas coisas não se usa o desenho da REC-02; o desenho fica só para o genérico. A tabela de decisão está em `regras-vigentes.md`, seção Ilustrações.
- A imagem real entra, voa e some com as mesmas receitas (REC-03 e REC-04): troca-se só o conteúdo. Ela ocupa a mesma área da ilustração.
- Print de tela: recorte só a parte que interessa, com cantos arredondados (~16 px), dentro do mesmo retângulo branco de adesivo.

- Arquivo oficial em `assets/logos/<marca>.png` ou `.svg`, colocado dentro do SVG da ilustração com `<image href="assets/logos/<marca>.png" x=".." y=".." width=".." height=".." />`.
- Para ficar no estilo adesivo, ponha atrás do logo um retângulo branco arredondado com `class="st"` (ele ganha contorno escuro e borda branca como as outras peças). Não redesenhe nem recolora o logo.
- Marca como assunto do caso: o logo é a peça central e entra com a ilustração.
- Marca citada no meio do caso: o logo fica num grupo próprio dentro do miolo (`<g id="iluN-logo">`) e ganha a mesma entrada da REC-03 no tempo da palavra: `entrada("#iluN-logo", <tempo da palavra>)`. Como está dentro do miolo, voa junto no fim. Som: um `pop_soft.mp3` nesse tempo.

## REC-03 — Entrada da ilustração

| Propriedade | Valor                                                     | Origem                                       |
| ----------- | --------------------------------------------------------- | -------------------------------------------- |
| Unidade     | O conjunto inteiro, de uma vez                            | medido                                       |
| Opacidade   | 0 → 100% em 4 quadros, linear                             | medido                                       |
| Escala      | 0,80 → 1,06 em 4 quadros, depois 1,06 → 1,00 em 5 quadros | pico e tempos medidos; 0,80 inicial estimado |
| Posição     | Nasce no lugar, não desliza                               | medido                                       |

## REC-04 — Voo até o botão

| Propriedade     | Valor                                                                                                                          | Origem                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| Duração         | 18 quadros (0,6 s)                                                                                                             | medido (18–19)                                 |
| Destino         | Centro do botão da resposta                                                                                                    | medido                                         |
| Curva de subida | Subida por quadro, em px: 4 · 8 · 14 · 21 · 29 · 32 · 38 · 40 · 40 · 40 · 34 · 30 · 25 · 19 · 12 · 10 (acelera, mantém, freia) | medido                                         |
| Lado            | Anda um pouco atrasado em relação à subida: progresso do lado = progresso da subida elevado a 1,25                             | trajetória curva observada; expoente escolhido |
| Escala          | 1,00 → 0,35 acompanhando o progresso                                                                                           | medido (~0,35)                                 |
| Opacidade       | Some nos 4 últimos quadros, já sobre o botão                                                                                   | medido                                         |
| Camada          | Passa na frente do botão                                                                                                       | medido                                         |
| Rotação         | Sem rotação                                                                                                                    | não esclarecido na referência                  |

## REC-05 — Pulso do botão

9 quadros, escala por quadro: 1,06 · 1,09 · 1,12 · 1,135 · 1,135 · 1,125 · 1,105 · 1,08 · 1,04 e volta a 1,00. Pico de +13,5%. Medido. Começa quando o voo termina.

## REC-06 — Saída dos botões (só no fim)

Os dois botões sobem a 1,135 em 4 quadros e depois vão a 1,17 enquanto a opacidade cai a 0 em 5,5 quadros. Na referência: crescem um pouco e somem em 8 quadros (medido); os valores de escala são escolhidos.

## REC-07 — Plano fechado

Corte seco (sem transição) para o mesmo vídeo ampliado. Vigente: 1,15× com ponto fixo em (540, 400). Referência: ~1,25× (estimado). Use menos ampliação quando o enquadramento do bruto já for fechado; confira se o queixo fica acima do cartão e o cabelo abaixo da tarja.

## REC-07b — Zoom in e zoom out na troca de quem fala (REG-12)

- No bloco de configuração, preencha `PLANOS` com um item por troca: `{ t: <tempo do corte>, zoom: 1 }` para o plano aberto e `{ t: <tempo>, zoom: 1.12, origem: "540px 480px" }` para o fechado. O tempo é o `imagem_ini` do trecho no mapa.
- É um corte seco de escala no `#cam`; nada é animado. Tarja, botões e ilustração ficam fora do `#cam` e não mudam.
- Valores escolhidos (não medidos em referência): 1,12 de ampliação e ponto fixo em (540, 480). Ajuste o ponto fixo para a altura dos olhos de quem aparece.
- Com `PLANOS` vazio, o vídeo fica com plano parado.

## REC-08 — Cartão final

- Entrada: opacidade 0 → 100% em 5 quadros e subida de 14 px em 8 quadros, freando. Fica até o fim. Medido.
- Vigente: folha de comentários do Instagram, 700×318 px em x 190–890, y 1150–1468, fundo branco, cantos de 30 px, com avatar, nome, o comentário pedido na fala, "Responder", coração e campo de comentar.
- Referência: print do perfil, 800×538 px, fundo escuro.
- Troque o conteúdo pelo que a chamada pede (comentário, perfil, link); mantenha o tamanho contido e o rosto livre.

## REC-09 — Efeitos sonoros (variante; a referência não tem)

Arquivos em `assets/sfx`. Uma tag `<audio>` por evento, cada uma com `id` próprio.

| Evento                | Arquivo                               | `data-start` | `data-duration` | `data-media-start` | `data-volume` |
| --------------------- | ------------------------------------- | ------------ | --------------- | ------------------ | ------------- |
| Entrada da ilustração | pop_soft.mp3                          | `entra`      | 0,42            | 0                  | 0,35          |
| Voo                   | whoosh2.wav e whoosh1.wav, alternando | `voo + 0,15` | 0,36 / 0,23     | 0                  | 0,22          |
| Pulso                 | pop.mp3                               | `voo + 0,6`  | 0,4             | 0,2                | 0,45          |
| Resposta dupla        | ding.mp3 (junto com o pop)            | `voo + 0,6`  | 1,0             | 0                  | 0,6           |
| Cartão                | card_iphone.wav                       | `FIM.cartao` | 0,42            | 0,08               | 0,4           |

Volumes calibrados para fala com média perto de −21 dB e pico perto de −1 dB. Foram definidos por medição de pico, não por escuta.

## Cortes da fala

`scripts/cortar.py` tira os respiros de dentro de cada trecho, encosta as pontas de cada trecho na voz e emenda um trecho no outro com a voz sobreposta (L-cut). Dentro do trecho, os pedaços são juntados com corte seco e um fade de áudio de 0,015 s.

| Opção             | Padrão           | Para quê                                                                                                                                                       |
| ----------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--respiros`      | 0,25 s           | Silêncio acima disso é cortado. `0` desliga                                                                                                                    |
| `--antes`         | 0,05 s           | Silêncio que sobra antes de cada fala                                                                                                                          |
| `--depois`        | 0,06 s           | Silêncio que sobra depois do fim da cauda de cada fala                                                                                                         |
| `--cauda`         | 0,35 s           | Até quanto tempo o script segue o fim baixo de uma palavra depois que a voz baixa, até o som chegar ao ruído de fundo. Não reduza                              |
| `--manter-pontas` | desligado        | Não mexe no começo e no fim de cada trecho                                                                                                                     |
| `--sobrepor`      | 0,1 s            | Máximo que o áudio de um trecho fica por cima do seguinte (REG-06c). O script reduz sozinho para caber no silêncio das pontas. `0` = corte reto                |
| `--emenda`        | `l`              | `l` = L-cut: a imagem troca quando a voz nova começa. `j` = J-cut: a imagem só troca quando a voz anterior acaba                                               |
| `--ruido`         | −32 dB           | Teto do que pode contar como silêncio. O script usa o menor entre esse valor e "ruído de fundo do trecho + 8 dB", para não tratar fim de palavra como silêncio |
| `--velocidade`    | 1 (sem acelerar) | Opcional, a critério de quem edita. Acelera vídeo e áudio por igual, sem mudar o tom                                                                           |

O script mede o volume em janelas de 10 ms, usa dois limites (um para "a voz baixou", outro, bem mais baixo, para "o som morreu": ruído de fundo do trecho + 12 dB), arredonda os cortes para fora (nunca tira áudio a mais por causa do quadro) e imprime um relatório de cada emenda entre trechos: tempo na edição, silêncio que sobrou de cada lado e quanto de áudio ficou sobreposto. Leia esse relatório e siga a seção "Não comer palavras" das regras; depois confira com `scripts/conferir_palavras.py`.

Os pedaços aparecem no mapa como `A.1`, `A.2`… Quando a fala de uma pessoa e a da outra estão no mesmo take, separe em dois trechos no `trechos.json` (um por pessoa): assim o mapa já dá o tempo exato de cada troca para o zoom da REC-07b.

No mapa, `ed_ini`/`ed_fim` são onde a voz do pedaço começa e acaba, e `imagem_ini` é onde a imagem do trecho entra. Use `imagem_ini` para os planos (REC-07b) e `ed_ini`/`ed_fim` para ilustração, voo e pulso. Por causa da sobreposição, o `ed_fim` de um trecho passa ~0,1 s do `ed_ini` do seguinte: o pulso de um caso cai em cima do começo do próximo, como previsto. Saída: 1080×1920, 30 fps, H.264 com quadro-chave a cada 15 quadros (bom para a prévia) e `<saida>_mapa.json` com a correspondência bruto → edição.
