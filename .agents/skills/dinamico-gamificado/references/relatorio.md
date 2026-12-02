# Relatório — Estilo "Ranking gamificado" (ref. Ketherin Kaffka)

**Data / versão:** 19/11/2026 · v1 · **Situação:** estudo (sem bruto ainda)
**Pasta de trabalho:** `_clonador/` · evidências em `evidencias/ref1/` · medições automáticas em `ref1/`

Legenda de confiança: **[M]** medido em quadros · **[E]** estimado · **[?]** não esclarecido.
Tempos em segundos do arquivo original, 30 fps constantes (1 quadro = 0,033 s).

---

## 1. O estilo em linguagem simples

Um talking head escuro e elegante que conta um **ranking de trás para frente (top 5 → 1º)**. A edição faz três coisas ao mesmo tempo:

1. **Prova o que ela fala com vídeos de outras pessoas** — cartões arredondados de Reels que aparecem **atrás da cabeça dela**, no topo do quadro.
2. **Marca cada posição do ranking** com um número gigante verde e translúcido atrás dela, e uma **listinha manuscrita no canto** que vai sendo preenchida (é o "gamificado": você fica até o fim para ver a lista completa).
3. **Troca o sistema de texto conforme o momento**: título com três fontes misturadas na abertura, legenda pequena quando há cartões, palavra grande quando não há.

Quase nada "voa": as entradas são curtas (5–12 quadros), as trocas de palavra são secas e as saídas são fade. O ritmo vem dos inserts e das mudanças de enquadramento, não de efeitos.

- **Uso pretendido:** assumido — Reels 9:16 de talking head com lista/ranking e exemplos de terceiros.
- **Identidade inicial:** a da referência (preto, branco, verde-limão), até você informar outra.
- **Limitações:** áudio **não foi ouvido** (só transcrito e medido); fontes identificadas por semelhança visual; uma única referência — regras com poucas ocorrências estão marcadas como hipótese.

## 2. Referência e cobertura

| ID     | Origem                                                                | Formato                           | Papel                | Cobertura                                                                                                                          |
| ------ | --------------------------------------------------------------------- | --------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| REF-01 | instagram.com/reels/DTJUDZeiVi-/ (perfil ketherink) → `refs/ref1.mp4` | 91,6 s · 1080×1920 · 30 fps · VP9 | Base única do estilo | Vídeo inteiro mapeado a 2 quadros/s (`mapa_01…04.png`); 18 janelas quadro a quadro; transcrição por palavra (`ref1/palavras.json`) |

Não examinado quadro a quadro: 24–32 s (cartões ampliados, só visto a 2 qps), 54,7–60,2 s (cartões 2-up, mesma família da REC-05). Últimos 2 s (89,6–91,6) são tela preta.

## 3. Estrutura do vídeo

| Bloco                  | Tempo     | Fala                                                                       | O que a edição faz                                                                                               |
| ---------------------- | --------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Gancho/título          | 0,0–4,4   | "Meu top 5 de formatos e estratégias de conteúdo pra você crescer em 2026" | REC-01 título de 3 fontes + faixa de 5 mini-cartões; troca por REC-02 "pra você crescer em 2026"                 |
| 5º Séries              | 4,4–16,6  | explica + para quem serve                                                  | lista ganha "5 - SÉRIES"; REC-05 dois cartões; REC-06 insert em tela cheia; REC-04 palavras grandes              |
| 4º Análises            | 16,6–34,5 | "O top 4 são as análises…"                                                 | REC-01 de novo ("top 4 / análises."); REC-07 rajada de 4 clipes; grade 2×2; cartões ampliados; REC-02 "e vender" |
| 3º Gamificado          | 34,5–42,6 | "…minha aposta é o conteúdo gamificado"                                    | REC-08 "3º" gigante + linha manuscrita datilografada; REC-09 close com palavra fantasma; dois cartões            |
| 2º Brutalmente honesto | 42,6–60,2 |                                                                            | REC-08 "2º"; REC-10 cartão único atrás da cabeça; REC-02 "boa pauta"; REC-04; dois cartões                       |
| 1º Monoflow            | 60,2–75,7 |                                                                            | REC-08 "1º" + "monoflow" serifado; REC-09 close; REC-11 grade de 8 cartões em cascata                            |
| Ponte                  | 75,7–79,8 | "Todas essas estratégias o Differson aplica…"                              | palavras fantasma no topo; REC-12 retrato oval com rótulo manuscrito                                             |
| CTA                    | 79,8–89,6 | "se você quer receber um documento… digita aqui molde"                     | REC-04 palavra a palavra; REC-02 "molde"; lista some; sem inserts                                                |

## 4. Fontes e identidade

Nomes de fonte são **aproximações por semelhança** — nenhuma foi confirmada por arquivo. Recortes: `fonte_A_top5.png`, `fonte_B_lanc.png`, `fonte_C_3lugar.png`, `fonte_D_legenda_lista.png`, `fonte_F_fantasma.png`.

| Papel                                                                                                                       | Aparência observada                                                                                  | Fonte provável / substituta                                                       | Cor e tratamento                                                      |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Sans pesada** (top, 5, 3º, "em algum", palavras do CTA, palavras fantasma)                                                | Grotesca neo, peso Bold, **espaçamento bem negativo** (letras quase encostando), caixa baixa         | Inter Bold / SF Pro Display Bold (visual muito próximo) — tracking ≈ −4 a −6% [E] | Branco puro; versão "apagada" em branco ~50–60% [E]; números em verde |
| **Serifada itálica** (formatos, crescer, lançamento, análises, e vender, boa pauta, monoflow, roteiro, estratégias, molde)  | Itálico condensado, alto contraste, "f" com descendente longo, caixa baixa, às vezes com ponto final | Instrument Serif Italic (muito provável)                                          | Branco **ou** verde, sempre 100% opaco                                |
| **Manuscrita em maiúsculas** (MEU, PRA VOCÊ, E ESTRATÉGIAS DE CONTEÚDOS, lista, NO FINAL DELE, o DIFFERSON, CHAMAR ATENÇÃO) | Marcador casual, versaletes irregulares, traço médio                                                 | [?] parecida com Patrick Hand SC / Gochi Hand; pode ser fonte nativa de app       | Branco ou verde; na lista, verde com contorno/sombra escura fina      |
| **"2026" da abertura**                                                                                                      | Pincel/marcador grosso branco                                                                        | [?] manuscrita de pincel — ocorrência única                                       | Branco                                                                |
| **Legenda**                                                                                                                 | Sans semibold pequena, caixa mista, com pontuação                                                    | Inter / SF Pro Semibold                                                           | Branco, sombra suave escura                                           |

**Cores** [M, amostradas; a compressão desloca um pouco]: verde-limão **#B5CC52** (#B3CE50 / #B8CA57 / #B7CC53 em três amostras); branco #FFFFFF; cena de fundo preta/grafite com luz quente lateral.

**Tamanhos relativos** [E, em % da largura do quadro de 1080 px]:

- "top": largura ≈ 38% · "5": altura ≈ 15% da altura do quadro · ordinal "3º": ≈ 75% da largura
- Serifada de título: 55–75% da largura conforme a palavra
- Palavra grande sans (REC-04): altura de x ≈ 3,5% da altura do quadro; bloco entre 30 e 70% da largura
- Legenda: altura de x ≈ 1,3% · manuscrita de apoio ≈ 1,2–1,5% · lista ≈ 1,6%

**Regra de mistura (recorrente):** cada bloco de título usa **sans + serifada itálica**, e a manuscrita entra só como anotação pequena. Na dupla, a **palavra de sentido** (substantivo/verbo que carrega a ideia) vai na serifada; o conector ou número vai na sans. O verde marca **um** elemento por bloco — o número ou a palavra serifada, nunca os dois.

**Entrelinha colada:** a linha serifada encosta/invade a linha sans de cima ("em algum / lançamento.": as hastes do "l" e do "t" sobem para dentro do "em algum"). É traço do estilo, não erro.

## 5. Receitas — letterings

### REC-01 · Título "top N" (0,0–2,9 e 16,7–18,9)

Componentes: manuscrita pequena "MEU" · "top" sans cinza-claro · número verde · serifada branca grande embaixo · 2 linhas manuscritas de apoio.

| Elemento    | Entrada [M]                                                                                                                                                                                  | Gatilho na fala                    |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| "MEU"       | aparece seco em 0,13 e sobe ~1% em 4 quadros                                                                                                                                                 | "Meu" 0,00                         |
| "top"       | **desce de fora do quadro** (por cima) até a posição: 0,27→0,53 = 8 quadros, desacelerando                                                                                                   | "top" 0,34                         |
| "5"         | surge por recorte em 0,60 (2–3 quadros, revela de baixo/esquerda) ~17% à direita do lugar final, depois **desliza para a esquerda** e encosta no "top": 0,67→0,87 = 6 quadros, desacelerando | "5" 0,58                           |
| "formatos"  | **revelação da esquerda para a direita**, letra a letra: ≈1,0→1,5 (em "análises.": 17,87→18,13 = 8 quadros)                                                                                  | "formatos" 1,22 / "análises" 18,18 |
| manuscritas | datilografadas, linha verde depois linha branca                                                                                                                                              | "e estratégias" 1,70               |

- **Camadas:** "top" e o número ficam **atrás da pessoa** (o cabelo cobre o "p" e parte do "5") — exige recorte da pessoa. "top" é branco a ~55–65% [E]; o número é verde 100%.
- **Posição:** "top N" no terço superior, levemente à esquerda do centro; serifada na altura do peito, sobre o corpo.
- **Saída:** bloco inteiro em **fade de 15 quadros** (2,47→2,97), sem mover, enquanto o texto seguinte já entra.
- **Variação "top 4":** o "4" vem **de cima, na diagonal** (17,0→17,27) em vez de vir da direita. Mesma duração.

### REC-02 · Palavra serifada que nasce atrás da cabeça

Ocorrências: "crescer" 3,03 · "e vender" 33,3 · "boa / pauta" 51,5 · "monoflow" 63,5 · "molde" 87,7.

- **Entrada [M]:** sobe ~6–8% da altura por trás de uma linha de máscara (em "crescer", a linha é o topo da cabeça): 3,07→3,20 = **5 quadros**, desacelerando, opacidade 100% desde o primeiro quadro. "boa pauta": 51,53→51,80 = 8 quadros.
- **Variação lateral:** "e vender" e "análises." revelam da esquerda para a direita em vez de subir (usada quando a palavra fica na altura do peito, não acima da cabeça).
- **Composição:** uma anotação manuscrita pequena fica **acima e à esquerda** ("PRA VOCÊ", "digita aqui" em sans pequena) e outra pode vir abaixo e à direita ("NO FINAL DELE").
- **Dupla "boa / pauta":** branco em cima, verde embaixo, deslocado ~10% para a direita, linhas sobrepostas.
- **Saída:** fade de 8–12 quadros ou corte.
- **Gatilho:** entra na palavra falada, 0–2 quadros depois do início dela.

### REC-03 · Legenda pequena

- 1 a 3 palavras, centralizada, em **y ≈ 61–63%** (altura do peito), nunca no rodapé [M].
- **Troca seca**, sem animação, no início da palavra falada. Mantém pontuação.
- **Só existe quando há cartões/inserts na tela.** Quando entra lettering grande (REC-01/02/04/09), a legenda some. Regra recorrente em todo o vídeo: **um sistema de texto por vez**.
- No insert de tela cheia (REC-06) ela vai para a direita do rosto da apresentadora reduzida.

### REC-04 · Palavra grande palavra a palavra

Ocorrências: 14,8–16,6 · 53,2–54,5 · 79,8–89,5 (CTA inteiro).

- Sans Bold branca, **1–2 palavras por vez**, no terço superior (**y ≈ 27–30%**), centralizada, **atrás da cabeça** (o cabelo corta as letras do meio: "pra quem tá", "documento").
- **Entrada:** nenhuma — a palavra aparece inteira em 1 quadro, já no primeiro quadro após o corte quando há corte [M: 14,77]. Troca seca no início de cada palavra falada.
- **Fecho da frase:** a última unidade fica e ganha embaixo uma **linha serifada verde** (REC-02) — "em algum / lançamento." (15,93), "de muito / roteiro.", "7 formatos / e estratégias" (84,2).
- **Ênfase por opacidade (CTA):** palavras de peso em branco 100% ("se você", "receber", "documento", "7 formatos", "eu vou"); palavras de passagem em branco ~50% ("detalhado", "mais", "aposto", "pra", "te enviar"). Algumas caem de 100% para 50% em ~6 quadros antes de trocar (81,5→81,67).
- **Saída:** fade de 8 quadros (16,47→16,73).

### REC-08 · Ordinal gigante ("3º", "2º", "1º")

- Sans Bold verde, **≈75% da largura**, opacidade ~25–35% [E] (parece modo de mesclagem claro: a luminária atrás fica esverdeada). **Atrás da pessoa**, topo-centro, com o "º" saindo um pouco à direita.
- **Entrada [M]:** desce de fora do quadro por cima, 34,53→34,80 = **8 quadros**, desacelerando; começa no mesmo quadro do **corte para o plano aberto**.
- Fica ~3 s; sai em fade (~10 quadros) quando entra cartão ou corte para close.
- Em cima dele, à esquerda, entra a **linha manuscrita branca datilografada** com o nome do item ("A MINHA APOSTA É O / CONTEÚDO GAMIFICADO"): ~0,7 caractere por quadro [M: 16 caracteres em 22 quadros], **acompanhando a fala** — a digitação pausa e retoma junto com as palavras.
- No fim da digitação, o item correspondente é preenchido na lista (REC-13).

### REC-09 · Close com palavra fantasma

Ocorrências: 37,47–38,67 ("que é esse que eu tô fazendo aqui") · 64,1–67,27 ("É unânime… mais / faz").

- **Corte seco para close** (rosto ~35% da altura) + palavra sans Bold grande (largura 30–60%) em **branco ~30–40%**, na **altura do peito/ombro**, lida "através" do corpo.
- Uma palavra por vez, troca seca na fala; a posição desce um pouco a cada grupo (y 58% → 64%) [E]. Na 2ª ocorrência as palavras **empilham** ("mais" fica, "faz" entra embaixo).
- Uso: aparte curto, frase de opinião, 1–3 s. Sem cartão, sem legenda.

### REC-13 · Lista manuscrita persistente

- Canto inferior esquerdo, **x ≈ 10%, y ≈ 69–80%**, cinco linhas "1 -" a "5 -" em verde manuscrito com contorno escuro.
- Aparece vazia junto com o primeiro item (~4,4 s) e **fica o vídeo inteiro**, inclusive por cima dos inserts de tela cheia.
- Cada item é preenchido quando o nome dele termina de ser dito: SÉRIES ~5,0 · ANÁLISES ~18,3 · GAMIFICAÇÃO ~37,0 · BRUTALMENTE HONESTO ~45,5 · MONOFLOW ~63,5.
- Some em fade no fim do 1º lugar (~67,0), antes do CTA.

## 6. Receitas — inserts

Todos os cartões têm **cantos bem arredondados** (raio ≈ 4–5% da largura do quadro), sem borda nem sombra visível, e ficam **atrás da pessoa e na metade de cima do quadro** — a cabeça dela sobrepõe a base dos cartões. Todos são **vídeo em movimento**, com as legendas originais do Reel de origem.

| Receita                                        | O que é                                                                                                                                                | Entrada → saída [M]                                                                                                                                             | Quando                                                                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **REC-05 Dois cartões**                        | 2 cartões verticais lado a lado, cada um ≈ 43% da largura, y 0–29%                                                                                     | Descem de cima com fade: 5,20→5,60 (**12 quadros**), o da direita ~4 quadros atrasado. Saída por corte                                                          | Mostrar 2 exemplos do formato. O cartão da esquerda pode trocar de clipe em cortes rápidos (~0,5 s cada) enquanto o da direita fica |
| **REC-06 Tela cheia + apresentadora reduzida** | Reel de exemplo ocupa o quadro; ela aparece **recortada, pequena (~45%)** na base sobre fundo escuro, legenda ao lado do rosto                         | **Corte seco** nos dois sentidos (11,20 e 14,77)                                                                                                                | Quando o exemplo merece ser visto de verdade (3,6 s)                                                                                |
| **REC-07 Rajada**                              | 4 Reels em tela cheia, 0,7–1,0 s cada, com 2–3 quadros de "flash" na troca; ela recortada **no canto superior direito (~25% da largura)**, sem moldura | Cortes secos 18,87 / 19,63 / 20,33 / 21,07 → 22,03                                                                                                              | "Olha a quantidade de perfil crescendo com essa ideia" — volume de prova                                                            |
| **Grade 2×2**                                  | 4 cartões, y 0–28%                                                                                                                                     | Corte seco; conteúdo dos cartões troca por dentro                                                                                                               | Continuação da prova, 22,0–25,5                                                                                                     |
| **Cartões ampliados**                          | 2–3 recortes grandes e sobrepostos, um deles semi-transparente, ocupando a metade de cima                                                              | Crossfade [?] — visto só a 2 qps                                                                                                                                | 27,3–32,3, enquanto ela lista "cases, estudos e pautas"                                                                             |
| **REC-10 Cartão único**                        | 1 cartão vertical (≈40%) ou 1 cartão largo (≈66%) centrado **atrás da cabeça**                                                                         | Fade-in de **10 quadros** (46,07→46,40) cruzando com a saída do ordinal. Saída: **desliza para a esquerda** em 9 quadros (51,53→51,83) enquanto a serifada sobe | Um exemplo só, com tempo de fala longo (5 s)                                                                                        |
| **REC-11 Grade de 8 em cascata**               | 4×2 capas de Reels com contagem de views, largura total, y 0–26%                                                                                       | Cada capa em fade de ~6 quadros, **uma a cada ~9 quadros**, esquerda→direita, linha de cima e depois a de baixo (67,33 → ~69,6)                                 | Clímax do 1º lugar: prova por quantidade                                                                                            |
| **REC-12 Retrato oval**                        | Foto em **elipse de borda esfumada** atrás da cabeça + rótulo manuscrito verde em arco por cima                                                        | Aparece seco em 77,0; fade de saída 79,6→79,87                                                                                                                  | Citar uma pessoa pelo nome                                                                                                          |
| **Faixa de 5 mini-cartões**                    | 5 miniaturas (≈14% cada) no topo, y 5–14%                                                                                                              | Surgem em sequência ~1,0→1,5; saem no fade do título                                                                                                            | Só na abertura: antecipa os 5 formatos                                                                                              |

**Critério de escolha do material [observado]:** sempre Reels verticais reais de criadores, enquadramento de rosto/meio corpo, que **sejam exemplo literal** do formato citado. Nenhum banco de imagens, nenhuma metáfora.

## 7. Montagem e câmera

- **21 planos em 91,6 s**; sem contar a rajada, ~16 cortes na apresentadora. Planos de 1,2 s a 16 s. Dois planos de **15–16 s sem corte nenhum** (22–37 e 38,7–54,7): ali o ritmo é dos inserts.
- **Três enquadramentos alternados por corte seco** (mesma câmera, reenquadrada): aberto (ela pequena, muito espaço em cima para cartões), médio, e close. Todo novo item do ranking começa com **corte para o aberto**; todo aparte vai para o **close**.
- **Movimento:** só o plano 1 tem aproximação lenta (~1,4%/s [M, rastreio automático]). O restante é estático. Sem zoom de impacto, sem tremor.
- **Cortes** caem no início de frase. Sem transições (nenhum dissolve, whip ou flash entre planos dela).
- Pausas entre frases foram retiradas [E, pela densidade da transcrição]; não medi os respiros.

## 8. Som

**[?] Não ouvi o áudio.** Medição automática: pico −2,0 dBFS, RMS −14,3 dBFS, sem batida estável detectada, cortes não sincronizados com ataques. Presença de trilha e de efeitos sonoros nas entradas **não foi verificada** — precisa de escuta antes de reproduzir.

## 9. Como o estilo decide

| Regra  | Quando                                                                     | Recurso                                                        | Força                         |
| ------ | -------------------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------- |
| REG-01 | Abertura e anúncio de um item por nome ("top 4 são as análises")           | REC-01                                                         | 2 ocorrências                 |
| REG-02 | Novo item do ranking                                                       | corte para plano aberto + REC-08 + linha datilografada + lista | 3 ocorrências (3º, 2º, 1º)    |
| REG-03 | Ela cita exemplos / "olha quanta gente"                                    | cartões (REC-05/10/11) com REC-03                              | recorrente                    |
| REG-04 | Frase de fecho de um bloco, sem exemplo na tela                            | REC-04 terminando em serifada verde                            | 3 ocorrências                 |
| REG-05 | Aparte curto de opinião                                                    | REC-09                                                         | 2 ocorrências                 |
| REG-06 | Nunca dois sistemas de texto juntos; nunca cartão junto com palavra grande | —                                                              | recorrente, sem exceção vista |
| REG-07 | CTA                                                                        | só REC-04/02, sem inserts, sem lista                           | 1 ocorrência                  |
| REG-08 | Quantidade de prova cresce até o 1º lugar (2 → 4 → 8 cartões)              | REC-05 → grade → REC-11                                        | hipótese (1 vídeo)            |

## 10. Pendências

- Ouvir o áudio (trilha, SFX, nível).
- Confirmar as três fontes; a manuscrita é a mais incerta.
- Examinar quadro a quadro 24–32 s (cartões ampliados).
- Opacidades e modo de mesclagem do ordinal são estimativas.
- Todo texto "atrás da pessoa" depende de recorte da apresentadora; a qualidade desse recorte no seu bruto precisa de teste.
- Os inserts da referência são Reels de terceiros: para aplicar, o material vem do seu conteúdo/roteiro, não deste vídeo.
