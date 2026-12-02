# Receitas

Quadro de 1080×1920 a 30 fps (1 quadro = 0,033 s). Todas as funções estão em `scripts/motor.py`; o uso real de cada uma está em `scripts/plano_exemplo.py`. Marcação: **[ref]** medido/observado na referência (detalhes em `relatorio.md`) · **[exec]** valor usado no vídeo aprovado.

## Camadas

De baixo para cima: vídeo do corte → camada `"tras"` (cartões e textos do topo) → recorte da pessoa → camada `"frente"` (legenda, textos do peito, manuscritas, palavras transparentes). Vídeo e recorte compartilham o mesmo enquadramento; os gráficos não se mexem com o zoom.

## Enquadramentos (`enquadra(t, *X_)`)

| Nome        | Escala / origem | Uso                              |
| ----------- | --------------- | -------------------------------- |
| `A_` aberto | 1,00 / topo     | cenas com cartões                |
| `T_` texto  | 1,08 / topo     | cenas com palavras no topo       |
| `M_` médio  | 1,18 / topo     | variação das cenas de texto      |
| `C_` close  | 1,36 / 50% 30%  | apartes com palavra transparente |

Origem no topo empurra a cabeça para baixo e nunca abre borda. `aproxima(0, fim)` faz a aproximação lenta 1,04→1,10 só no gancho [ref: ~1,4%/s]. O bruto aprovado já era mais fechado que a referência; se o seu for mais aberto, recalcule as escalas olhando onde fica o topo da cabeça.

**Medir a cabeça antes de posicionar:** extraia quadros a cada 0,5 s e veja onde fica o topo do cabelo (no vídeo aprovado: 17 a 21% da altura no aberto, caindo para 9 a 13% quando ela se inclina). Texto do topo deve terminar acima disso ou ficar no máximo 30 a 55% coberto.

## REC-01 · Título do gancho [ref + exec]

Sequência do vídeo aprovado (0 a 4,5 s):

1. `manuscrito("frente", "ESSES FORAM OS", …, topo 985, esq 150, 54)` no primeiro quadro.
2. Faixa de 5 miniaturas no topo: `cartao_foto` 151×200 em y 150, x 122 + k·171, uma a cada 0,1 s, fade de saída 15 quadros.
3. `texto("frente", "serif", "formatos", …, topo 1000, 260, anim="revela")` na palavra falada (8 quadros, esquerda→direita).
4. Manuscrita verde de apoio abaixo e à direita (topo 1262).
5. Bloco sai em fade de 15 quadros enquanto o próximo entra: `texto("tras", "sans", "vender", topo 160, 190, op=0.62, anim="cai")` (8 quadros, desce de fora do quadro) e `texto("frente", "serif", "3 milhões", topo 1000, 240, cor=VERDE, anim="sobe", quadros=6, som="ding")`, com manuscritas "MAIS DE" acima à esquerda e "NUM ÚNICO MÊS" abaixo à direita.

Regra: sans esmaecida no topo atrás da pessoa + serifada grande no peito na frente; verde só no número/valor.

## REC-02 · Serifada que nasce de trás de uma máscara [ref]

`anim="sobe"`: sobe 110% da própria altura em 5 a 8 quadros (`quadros=6`), 100% opaca desde o primeiro quadro, `power3.out`. Entra 0 a 2 quadros depois do início da palavra. Variação lateral `anim="revela"` (8 quadros) para palavra no peito ou linha de fecho.

- Dupla branco + verde [exec]: duas chamadas na mesma linha com `esq=` fixo ("muito mais" esq 95 / "rápido." esq 625, topo 172, 122 px), ou em duas linhas deslocadas ("viralizar" dx −90 topo 168 / "e gerar desejo" dx +40 topo 246).
- Com anotação: manuscrita pequena acima à esquerda e outra abaixo à direita.

## REC-03 · Legenda pequena [ref]

`legendas(a, b, trocar={…})`: 1 a 3 palavras (até 17 letras), Inter 600 de 46 px, centralizada em y 1180 (61%), troca seca na fala, com pontuação. Só enquanto há cartão. Use `trocar` para consertar a transcrição ("$97" → "R$ 97").

## REC-04 · Palavras grandes [ref + exec]

`palavras_grandes([(texto, tempo, opacidade[, tamanho])…], fim)`: sans 108 px no topo 172, atrás da pessoa, uma unidade de 1 a 2 palavras por vez, sem animação (pop). Opacidade 1 para palavra de peso, .5 para passagem. Unidades com mais de ~13 letras: passe tamanho 98 a 104.
Fecho: `texto("tras", "serif", "…", t, fim, SER, 108–130, cor=VERDE, anim="revela")` embaixo da última unidade, entrando na palavra falada; a entrelinha é colada de propósito (a serifada invade a linha de cima). Ambas saem em fade de 8 quadros. Em frases longas, faça dois blocos com troca de enquadramento no meio (T → M).

## REC-05 · Dois cartões [ref + exec]

`cartao_video(arq, t0, t1, x, 24, 464, 560, ("desce", t0+0.03, 12))` em x 40 e x 576; o da direita entra 4 quadros depois. Descem 90 px com fade em 12 quadros, cantos de 48 px, saem no corte. A cabeça cobre a base interna dos cartões: é o visual do estilo.

## REC-10 · Cartão único [ref + exec]

`cartao_video(arq, …, 324, 24, 432, 560, ("fade", t, 10), sai=("esquerda", t2, 9))`: centrado atrás da cabeça, fade de 10 quadros; sai deslizando para a esquerda em 9 quadros enquanto a serifada do fecho sobe.

## REC-11 · Grade de 8 capas em cascata [ref + exec]

`cartao_foto(f"s{k+1}.jpg", t, fim, 29 + (k % 4)*259, 20 + (k // 4)*254, 245, 240, t + 0.03 + k*0.13)`: 4×2, uma capa a cada 0,13 s (na referência 0,3 s; o dono do estilo pediu a grade pronta no gesto). Cada uma entra em fade de 6 quadros, sem som próprio: um `som_em(t)` (whoosh) para a grade inteira. Começa **no gesto** de apontar/olhar para cima.

## REC-09 · Close com palavras transparentes [ref, regra do dono]

`enquadra(t, *C_)` + `fantasma(texto, t0, t1)` para **toda** a fala do close, em grupos de até 13 letras, trocando seco no início da primeira palavra de cada grupo. Linha e tamanho fixos. Sem cartão, sem legenda.

## REC-13 · Lista manuscrita preenchida [ref, adaptada]

Números fixos sem digitar (`manuscrito("frente", "1 -", …, topo 1150 + k*80, esq 90, 70, cor=VERDE, digita=False, contorno=True)`) desde o início do trecho; cada item (`esq 190`) é digitado quando o nome dele é dito. Tudo sai em fade de 8 quadros no fim do trecho. Na referência a lista tem 5 itens e fica o vídeo inteiro (ranking); no vídeo aprovado tem 3 etapas e vive só num trecho.

## REC-14 · Citação em preto e branco [dono]

No `trechos.json`, marque o trecho com o quarto campo `"pb"`: o corte grava preto e branco (saturação 0, contraste 1,18) e voz de telefone (passa-faixa 450 a 2800 Hz, +7 dB). Se a citação começa no meio de uma frase, divida em dois trechos no ponto mais baixo da energia entre as palavras. Na tela: título manuscrito no topo (`"O QUE O MERCADO FALA:"`, topo 185, 64 px) desde a frase que anuncia, e a citação escrita em 3 a 4 linhas manuscritas de 74 px no peito (topos 1000, 1086, 1172, 1258; esq 110), cada linha começando quando é falada; uma linha em verde. Sem recorte.

## REC-15 · Valor / preço [exec]

`texto("frente", "sans", "R$", …, topo 960, 170, op=0.62, anim="revela", esq=270)` + `texto("frente", "sans", "97", …, cor=VERDE, anim="desliza", esq=500, som="ding")` no peito, saindo em fade de 5 quadros quando os cartões entram.

## REC-16 · CTA [ref + regra do dono]

Palavras grandes até o verbo ("é só você / comentar"), depois no peito e na frente: `manuscrito("frente", "COMENTA AQUI:", …, topo 985, esq 200, 54, cps=40)`, `texto("frente", "serif", "eu quero", …, topo 1000, 250, cor=VERDE, anim="sobe", quadros=6, som="ding")` e a segunda ação em manuscrita (`topo 1300, 64, cps=45`). O bloco sai junto no corte, sem fade.

## Não executadas (só na referência)

Número gigante de posição "3º" (sans verde ~30% de opacidade, 75% da largura, cai de cima em 8 quadros no corte para o aberto, com linha manuscrita digitada), insert em tela cheia com a apresentadora recortada e reduzida, rajada de 4 clipes, retrato oval com rótulo. Medidas em `relatorio.md`; se for usar, teste um trecho curto antes.

## Preparar inserts

```text
# trecho de video para cartao (540x960, sem audio, keyframe a cada 0,5 s)
ffmpeg -ss <ini> -t <dur> -i <video> -an -vf "scale=540:960:force_original_aspect_ratio=increase,crop=540:960,fps=30" -c:v libx264 -crf 20 -g 15 -pix_fmt yuv420p PROJ/assets/ins/v_a.mp4
# capa parada para grade e miniaturas
ffmpeg -ss <t> -i <video> -frames:v 1 -vf "scale=360:640:force_original_aspect_ratio=increase,crop=360:640" -q:v 3 PROJ/assets/ins/s1.jpg
```

Olhe uma folha de contato de cada vídeo de exemplo antes de escolher o trecho; nome de arquivo não diz o conteúdo.

## Regras do HyperFrames que o motor já respeita

Vídeo de cartão fica dentro de um invólucro sem tempo (o invólucro é animado; o `<video>` é que tem `data-start`). Animações agem no filho `.in`, nunca no `.clip`. Recortes são `<video>` WebM com alfa e `data-layout-allow-occlusion`. Sem filtro CSS em vídeo: o preto e branco é gravado no corte.
