# Receitas e identidade

Medidas em px num quadro 1080x1920, 30 fps. "Medido" = medido no Reel de referência; "escolhido" = valor adotado na aplicação aprovada.

## REC-01 — Tela dividida

- Painel de cima: y 0–952 (vídeo de exemplo). Painel de baixo: y 952–1920 (quem fala). Medido.
- Sem linha, borda ou sombra na emenda. Entra e sai por corte seco.
- Painel de baixo: o vídeo do apresentador inteiro (1080x1920) dentro de uma janela de 968 px de altura. A janela é posicionada para os olhos ficarem a uns 500 px do topo do painel (escolhido; na referência, ≈ 448 px). Sobra o alto do painel livre para a legenda.
- A cada frase o recorte alterna entre dois tamanhos (100 % e 105 %, com o ponto fixo nos olhos). Disfarça a emenda do corte. Na referência a diferença é ≈ 5–6 % (estimado).
- Posição dos olhos: `montar.py` estima por cor de pele em 7 quadros da frase. Falha quando a mão cobre o rosto; corrija com `"olhos": {"19": [540, 900]}` no `projeto.json`.

## REC-02 — Legenda de uma palavra na emenda

- Caixa: 87 px de altura, y 916–1003, centrada em x = 540, cantos retos. Medido.
- Respiro lateral: 15 px entre a letra e a borda (medido); no CSS, `padding: 0 13px`.
- Texto: Inter 600, 57 px, `line-height: 83px`, `letter-spacing: -0.2px` (escolhido; reproduz a largura das palavras da referência a 1 %).
- Entrada: `scaleX` 0,8 → 1 em 0,05 s, `power2.out`, pivô no centro. Medido: 80 % → 97 % → 100 % em 3 quadros a 60 fps. A altura não muda. Sem fade nem blur.
- Saída: corte seco para a próxima palavra. Some nas pausas: se a pausa até a próxima palavra for menor que 0,12 s, a palavra fica até a seguinte entrar.
- Duração mínima: 3 quadros. Palavras com tempo zero na transcrição são empurradas 3 quadros.
- Tempos: **sempre da transcrição do vídeo já cortado**, nunca da do bruto.
- Variante baixa (tela cheia com a legenda na boca): `top: 1240px` (frases listadas em `legenda_baixa`).

## REC-03 — Seta desenhada

- Vermelho puro com contorno preto de 8 px visíveis (traço de 16 com `paint-order: stroke`), haste curva que engrossa de 3 a 50 px, cabeça triangular de 216 px de base.
- Posição padrão: nasce no painel de baixo (180, 1237), curva pela esquerda e termina com a ponta perto de (343, 730) no painel de cima.
- Entrada: revelada ao longo do caminho da cauda à ponta em 0,1 s, velocidade constante (medido: 5 quadros a 60 fps, 4 → 33 → 56 → 76 → 96 → 100 %). Implementação: máscara SVG com um traço largo e `stroke-dashoffset` animado.
- Permanência: parada até o fim da frase. Saída: corte seco.
- O desenho é próprio, aproximado ao da referência. A variante que acompanha um alvo em movimento não foi reproduzida.

## REC-04 — Vídeo de exemplo no painel de cima

- Recorte para 1080x952 conforme o tipo da fonte:
    - `vertical` (padrão): largura inteira, janela começando em `topo` (fração da altura, padrão 0,06).
    - `horizontal`: 16:9 de verdade, corta as laterais.
    - `horizontal_em_vertical`: 16:9 com barras pretas dentro de um arquivo 9:16.
- Desfoque do texto: gradual no terço de baixo (a partir de y 640, total em y 750, sigma 22). Desliga com `sem_desfoque`.
- Rosto de terceiros: `borrar: [x0, y0, x1, y1]` no painel 1080x952, sigma 45, borda suave de 40 px.
- Sem som (o áudio do exemplo não entra).
- Grade 3x2: seis fontes em células de 360x476, cada uma começando 3 s depois da anterior no próprio arquivo.
- Baixou da internet em webm ou com corte de trecho? Reconverta antes (`-vf setpts=PTS-STARTPTS,fps=30`), senão o trecho pode sair vazio.

## REC-05 — Tela cheia com zoom lento

- O mesmo vídeo do apresentador em tela inteira, por cima de tudo menos da legenda.
- Zoom linear, sem aceleração, pivô no centro (540, 960): 5 % por segundo, limitado a +12 % no total. Medido na referência: +12 % em 2,4 s.
- Entra e sai por corte seco.

## REC-06 — Música e efeitos

- Música: um arquivo, cortado no tamanho do vídeo, fade de entrada 0,5 s e de saída 1,5 s. Volume: ajuste para ficar uns 18 dB abaixo da voz (a voz sai normalizada em −14 LUFS). Meça o volume médio do arquivo com `volumedetect` e calcule `volume = 10^((−34 − média)/20)`.
- Efeitos: cada um preso a uma palavra da frase (ou ao início dela), com volume, duração máxima e atraso próprios. Fade de saída de 0,25 s.
- Volumes aprovados no teste (arquivos de biblioteca com pico perto de 0 dB): whoosh 0,25–0,6; pop 0,45; caixa registradora 0,45; clique de câmera 0,8; clique de mouse 0,9; grilos 0,22; "resposta errada" 0,16; sino 0,3; "badum tss" 0,3.

## projeto.json

Fica na pasta do projeto. Caminhos podem ser absolutos ou relativos a essa pasta. Há um exemplo completo em `exemplo_projeto.json`.

| Chave                | Conteúdo                                                                                                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bruto`              | Cópia 1080x1920 do bruto                                                                                                                                                                                                    |
| `fps`                | Padrão 30                                                                                                                                                                                                                   |
| `trechos`            | `[[início, fim, encaixar], ...]` em segundos do bruto, na ordem do vídeo. `encaixar: true` quando o trecho começa num recomeço de frase: o script procura o ponto de menor som perto do início                              |
| `sem_corte`          | Índices de trechos em que a pausa interna fica                                                                                                                                                                              |
| `junta`              | Índices de trechos que continuam a frase anterior (não contam como frase nova)                                                                                                                                              |
| `pausa_max`          | Pausa interna máxima em segundos (padrão 0,28)                                                                                                                                                                              |
| `fontes`             | `{id: {arquivo, tipo, topo, sem_desfoque, borrar}}`                                                                                                                                                                         |
| `grade`              | Seis ids de fonte                                                                                                                                                                                                           |
| `broll`              | Uma lista por frase: `[[palavra que dispara ou null, fonte, início na fonte], ...]`. `fonte` é um id de `fontes`, `"CHEIO"` (tela cheia) ou `"GRADE"`. A palavra que dispara precisa estar a mais de 1 s do início da frase |
| `setas`              | `[[frase, "palavra"]]`                                                                                                                                                                                                      |
| `legenda_baixa`      | Índices de frases com a legenda na posição baixa                                                                                                                                                                            |
| `olhos`              | Correção manual: `{"índice da frase": [x, y]}` no quadro 1080x1920                                                                                                                                                          |
| `sfx`                | `[[frase, palavra ou null, arquivo, volume, duração máx, atraso], ...]`                                                                                                                                                     |
| `musica`             | `{arquivo, inicio, volume}`                                                                                                                                                                                                 |
| `identidade`         | `{fonte, peso, corpo, cor_caixa, cor_texto, cor_seta}`                                                                                                                                                                      |
| `encoder`            | Argumentos do ffmpeg para vídeo (padrão libx264 crf 18; com placa Nvidia: `["-c:v","h264_nvenc","-preset","p5","-rc","vbr","-cq","22","-b:v","0"]`)                                                                         |
| `video_apresentador` | Nome do corte em `hf/assets/` (padrão `apresentador.mp4`)                                                                                                                                                                   |

O número de listas em `broll` tem que ser igual ao número de frases que `cortar.py` informa.

## Comandos

```
python -I -X utf8 scripts/cortar.py --projeto <pasta>            # corta e grava pedacos.json
(transcrever <pasta>/hf/assets/apresentador.mp4 -> <pasta>/corte_palavras.json)
python -I -X utf8 scripts/conferir_corte.py --projeto <pasta>    # procura repetições
python -I -X utf8 scripts/montar.py --projeto <pasta>            # gera o projeto HyperFrames em <pasta>/hf
python -I -X utf8 scripts/montar.py --projeto <pasta> --sem-video   # só reescreve o HTML
```

A pasta `hf/` precisa ser um projeto HyperFrames: crie com `npx hyperframes init hf` antes do primeiro `montar.py`.

Transcrição: aceita `[[início, fim, "palavra"], ...]` ou `[{"text", "start", "end"}, ...]`. Com o HyperFrames: `npx hyperframes transcribe <arquivo> --model small --language pt` (sem `--language` ele traduz para inglês).

## Identidade

| Elemento           | Padrão                                  | Trocável                 |
| ------------------ | --------------------------------------- | ------------------------ |
| Caixa da legenda   | Branco puro, 87 px de altura            | Cor                      |
| Texto da legenda   | Preto, Inter SemiBold 57 px, minúsculas | Fonte, peso, corpo, cor  |
| Seta               | Vermelho puro, contorno preto           | Cor                      |
| Divisão            | 952 / 968 px                            | Não (é o estilo)         |
| Posição da legenda | Sobre a emenda                          | Não, salvo na tela cheia |

A fonte da referência não foi identificada (parece Proxima Nova Bold). Entre 12 fontes testadas, Inter SemiBold foi a que mais coincidiu; Montserrat fica 7 % mais larga e mais pesada.
