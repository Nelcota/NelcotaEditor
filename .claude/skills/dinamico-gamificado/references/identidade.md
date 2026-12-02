# Identidade

## Padrão (o que foi aprovado)

| Papel                                                       | Fonte                   | Arquivo                                                 | Tratamento                                              |
| ----------------------------------------------------------- | ----------------------- | ------------------------------------------------------- | ------------------------------------------------------- |
| Sans pesada (palavras grandes, palavra transparente, valor) | Inter Bold              | embutida no HyperFrames                                 | espaçamento −0,055 em, caixa baixa                      |
| Serifada itálica (palavra de sentido, fechos, CTA)          | Instrument Serif Italic | `assets/fonts/InstrumentSerif-Italic.ttf` (licença OFL) | espaçamento −0,02 em, caixa baixa, pode ter ponto final |
| Manuscrita (anotações, lista, citação)                      | Caveat Brush            | `assets/fonts/CaveatBrush-Regular.ttf` (licença OFL)    | MAIÚSCULAS, +0,03 em; na lista, sombra escura fina      |
| Legenda                                                     | Inter 600, 46 px        | embutida                                                | branco, sombra suave                                    |

Na referência a sans e a serifada batem por semelhança visual (não confirmadas por arquivo). A manuscrita original **não foi identificada**; Caveat Brush é a substituta usada e aprovada.

**Cores:** verde-limão `#B5CC52` (amostrado na referência em três pontos), branco puro, branco 50% (palavra de passagem), branco 62% (sans esmaecida do título), branco 36% (palavra transparente). Cena escura ajuda: sobre roupa clara, confira o contraste do verde e do branco translúcido antes de multiplicar.

## Limites de largura (fontes padrão, quadro de 1080 px)

| Elemento                  | Tamanho      | Cabe até                             |
| ------------------------- | ------------ | ------------------------------------ |
| Palavra grande sans       | 108 px       | ~13 letras (acima disso 98 a 104 px) |
| Palavra transparente      | 148 px       | 13 letras                            |
| Serifada de fecho no topo | 108 a 130 px | ~22 letras em 108 px, ~10 em 130 px  |
| Serifada no peito         | 240 a 260 px | 8 a 9 letras                         |
| Manuscrita de citação     | 74 px        | ~24 letras por linha                 |
| Legenda                   | 46 px        | 17 letras                            |

## O que pode mudar

- **Cor de destaque:** `VERDE` em `scripts/motor.py` (uma cor só; ela marca um elemento por bloco).
- **Fontes:** troque as `@font-face` e as classes `.sans`, `.serif`, `.hand` no CSS do motor e coloque os arquivos em `PROJ/assets/fonts/`. Refaça a tabela de larguras com um quadro de teste; não esprema letra para caber, quebre ou reduza.
- **Formato:** tudo foi feito e testado só em 1080×1920 a 30 fps.

## Sons

`assets/sfx/`: `pop_soft`, `pop`, `whoosh1/2`, `typing/2/3`, `ding`. Vieram da biblioteca de efeitos do dono da skill (Botanica v4 / UI). Uso pessoal; confira a licença antes de distribuir o pacote para terceiros. A música não vai no pacote: é escolhida por vídeo.

## Modelo de recorte

`assets/modelos/rvm_mobilenetv3_fp32.torchscript`: Robust Video Matting (PeterL1n), licença GPL-3.0.
