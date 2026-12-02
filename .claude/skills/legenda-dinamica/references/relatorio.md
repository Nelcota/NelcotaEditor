# Relatório — Estilo "faixa de cinema + legenda viva"

**Data / versão:** 19/11/2026 · v1 · **Pasta de trabalho:** `_clonador/` · **Situação:** estudo (sem bruto ainda)

> **Como ler este relatório dentro da skill.** É o estudo original da referência (um Reel de talking head, 46,6 s), em duas passadas. Ele descreve o que foi **observado**; o que se **executa** está em `regras-vigentes.md` e `receitas.md`. Três pontos daqui foram superados depois:
>
> 1. As entradas dos blocos aparecem como "fade". Medição posterior mostrou deslocamento: palavra regular sobe de baixo ≈30 px (até ≈70 px) em 4–6 quadros; negritos entram de lado com borrão horizontal em até 15 quadros ("empreendedor") ou surgem da esquerda para a direita em ≈10 quadros ("criatura").
> 2. As receitas REC-01 a REC-03 daqui foram renumeradas e ampliadas em `receitas.md` (REC-01 a REC-05).
> 3. As pastas `ev/`, `med/` e `ref1/` citadas como evidência ficaram no projeto do estudo e não acompanham a skill.

## 1. O estilo em linguagem simples

Uma pessoa falando sem parar, filmada de perfil dentro de um carro à noite, mostrada numa **faixa quase quadrada no meio de um quadro 9:16 preto**. A fala foi apertada até não sobrar respiro (maior pausa: 0,38 s). A cada frase há um **corte seco no mesmo ângulo**, quase sempre com um pequeno salto de enquadramento. A legenda tem **dois modos que se alternam**: uma legenda corrida simples (1 a 3 palavras, embaixo, trocando seca) e um **bloco de destaque** que se monta palavra a palavra, com uma palavra em negrito maior. Não há B-roll, emoji, cor de destaque, barra de progresso nem CTA final.

- **Uso pretendido:** Reels 9:16 de fala direta (assumido; a pessoa ainda não mandou o bruto).
- **Identidade inicial:** a da referência (branco sobre imagem escura, grotesca tipo Helvetica).
- **Escolhas explícitas da pessoa:** cortes bem dinâmicos, quase nenhuma pausa na fala, legenda aparecendo na tela.
- **Limitações relevantes:** áudio analisado só por medição, não por escuta — presença de trilha **não esclarecida**. Fonte exata não identificada. Uma única referência: tudo aqui é hipótese de estilo sustentada por 46,6 s.

## 2. Referência e cobertura

| ID     | Arquivo / origem                                                                                       | Duração, dimensões, fps               | Papel                | Cobertura                                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| REF-01 | `refs/ref1.mp4` · instagram.com/reels/DYNmcB2onl0 (perfil guilhermebenchimol, publicado em 11/05/2026) | 46,6 s · 1080×1920 · 30 fps constante | Base única do estilo | Vídeo inteiro em folha a 2 qps; os 19 cortes conferidos quadro antes/depois; 5 janelas quadro a quadro da legenda; final conferido |

**Método:** folhas de contato (`ev/geral_1.png`, `ev/geral_2.png`), pares de corte (`ev/cortes_pares.png`), tiras quadro a quadro (`ev/txt_*.png`, `ev/final_*.png`), transcrição com tempo por palavra (`ref1/palavras.json`, Whisper, conferida contra o texto na tela), medições Sharingan (`ref1/analysis.json`, `ref1/brief.md`), envelope de áudio em janelas de 20 ms. Tempos em segundos e quadros a 30 fps do arquivo original.

## 3. Inventário

### Cortes (19 cortes, 20 planos — todos conferidos como corte seco)

| Plano | Início–fim (s) | Dur. | Fala                                                                                          | Legenda                                        |
| ----- | -------------- | ---- | --------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1     | 0,00–1,97      | 1,97 | Se você tem um negócio que depende de você,                                                   | Bloco alto-direita                             |
| 2     | 1,97–4,13      | 2,17 | você não tem um negócio, você tem um trabalho,                                                | Bloco alto-direita (2 blocos em sequência)     |
| 3     | 4,13–6,07      | 1,93 | você só não entendeu direito isso.                                                            | Bloco embaixo                                  |
| 4     | 6,07–10,73     | 4,67 | Para que você tenha um negócio de verdade, você precisa ser, no longo prazo, substituível.    | Corrida + 2 blocos embaixo                     |
| 5     | 10,73–12,73    | 2,00 | E aí você precisa encontrar o momento                                                         | Corrida                                        |
| 6     | 12,73–18,40    | 5,67 | onde o seu personagem… vai se transformando. Então no começo você é um empreendedor executor, | Corrida + bloco curto embaixo                  |
| 7     | 18,40–21,17    | 2,77 | depois você começa a virar um empreendedor gestor,                                            | Corrida + bloco embaixo                        |
| 8     | 21,17–24,20    | 3,03 | você começa a se preocupar cada vez mais com os temas de pessoas,                             | Corrida + bloco embaixo                        |
| 9     | 24,20–28,77    | 4,57 | você vai fazendo a meritocracia interna, você vai permitindo com que os talentos cresçam,     | Bloco alto → corrida → bloco alto              |
| 10    | 28,77–31,77    | 3,00 | com que as pessoas que não são tão talentosas vão saindo.                                     | Corrida → bloco alto                           |
| 11    | 31,77–32,63    | 0,87 | Em um belo momento                                                                            | Corrida                                        |
| 12    | 32,63–34,63    | 2,00 | vão surgir pessoas melhores do que você                                                       | Bloco alto                                     |
| 13    | 34,63–35,70    | 1,07 | e essas pessoas vão ser                                                                       | Corrida                                        |
| 14    | 35,70–37,27    | 1,57 | as pessoas que vão te substituir.                                                             | Corrida                                        |
| 15    | 37,27–38,37    | 1,10 | E é nesse momento                                                                             | Corrida                                        |
| 16    | 38,37–40,93    | 2,57 | que a criatura fica maior do que o criador.                                                   | Bloco alto                                     |
| 17    | 40,93–43,13    | 2,20 | E é justamente essa a beleza de empreender.                                                   | Corrida → bloco embaixo                        |
| 18    | 43,13–43,80    | 0,67 | Construir                                                                                     | Corrida                                        |
| 19    | 43,80–45,27    | 1,47 | empresas feitas para durar,                                                                   | Bloco embaixo (continua a palavra do plano 18) |
| 20    | 45,27–46,60    | 1,33 | independente de você.                                                                         | Bloco embaixo                                  |

Duração dos planos: mediana 2,0 s, média 2,3 s, de 0,67 a 5,67 s. Os planos encurtam no fim (planos 11–20: média 1,5 s).

### Estado por área

| Área                      | Estado                                                                                                                      | Observações                                                                                                                                                                                                      |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Montagem e pausas         | **Observado**                                                                                                               | 162 palavras em 46,6 s (≈209 palavras/min). Só 7 intervalos entre palavras passam de 0,15 s; o maior tem 0,38 s. Nenhum trecho de silêncio abaixo de −32 dB por 0,12 s.                                          |
| Composição                | **Observado**                                                                                                               | Imagem em faixa de 1080×938 px (y 491–1429, centrada), pretos em cima e embaixo de ≈490 px cada. Perfil do rosto à esquerda, janela do carro à direita.                                                          |
| Legenda e destaques       | **Observado**                                                                                                               | Dois modos (REC-02 e REC-03).                                                                                                                                                                                    |
| Movimento de câmera       | **Observado**                                                                                                               | Câmera na mão/fixada no carro, deriva leve (≤0,7 % da largura/s). **Zoom animado ausente** nos planos medidos (escala ≤0,15 %/s). Mudança de tamanho só acontece no corte.                                       |
| B-roll, inserts, gráficos | **Ausente** em todo o vídeo.                                                                                                |
| Transições                | **Ausente** — só corte seco. Sem fade de entrada nem de saída; o vídeo termina seco em 46,6 s com a última legenda na tela. |
| Cor e textura             | **Observado**                                                                                                               | Noturno, exposição baixa, só luz ambiente (postes, faróis, reflexo vermelho no rosto). Cantos escuros. Sem grão detectável (compressão pode esconder). A exposição varia de plano para plano e não foi igualada. |
| Som                       | **Não esclarecido**                                                                                                         | Ver seção 8.                                                                                                                                                                                                     |

## 4. Como o estilo escolhe o que fazer

| Regra                                       | Quando usar / evitar                                                                                                                                                                                                                                        | Recurso | Evidência                                                                                                           | Força                              |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| REG-01 Fala sem respiro                     | Remover toda pausa entre frases até sobrar ≤0,4 s; manter pausas curtas (0,2–0,4 s) antes da palavra de impacto ou depois do ponto final.                                                                                                                   | REC-01  | Pausas restantes: antes de "substituível" (0,38 s), depois de "empreender." (0,36 s), depois de "verdade," (0,32 s) | Recorrente                         |
| REG-02 Corte no limite da frase             | O corte cai entre orações, não no meio de palavra. 12 dos 19 cortes coincidem com vírgula/ponto; os demais caem entre grupos de palavras. Evitar cortar só por ritmo: os cortes **não** seguem batida.                                                      | REC-01  | Tabela de planos; Sharingan: "cuts are not synced to audio"                                                         | Recorrente                         |
| REG-03 Salto de enquadramento               | A cada corte, mudar um pouco o tamanho do plano (mais fechado/mais aberto) para o pulo parecer intencional.                                                                                                                                                 | REC-01  | `ev/cortes_pares.png` (ex.: 123→124, 181→182, 952→953)                                                              | Recorrente; amplitude estimada     |
| REG-04 Legenda corrida para o "caminho"     | Trechos de ligação e de construção do raciocínio vão em legenda simples, 1–3 palavras.                                                                                                                                                                      | REC-02  | Planos 5, 6, 11, 13, 14, 15                                                                                         | Recorrente                         |
| REG-05 Bloco de destaque para a "conclusão" | A oração que fecha uma ideia vira bloco empilhado, com **uma** palavra em negrito (duas só em oposição: "criatura / criador").                                                                                                                              | REC-03  | 17 blocos no vídeo (seção 12)                                                                                       | Recorrente                         |
| REG-06 Qual palavra fica em negrito         | O substantivo/verbo que carrega a ideia: negócio, trabalho, entendeu, longo, substituível, transformando, empreendedor, temas, fazendo, cresçam, talentosas, melhores, criatura/criador, beleza, empresas, independente. Nunca artigo, preposição ou "não". | REC-03  | Idem                                                                                                                | Recorrente                         |
| REG-07 Onde fica o bloco                    | Alto-direita quando a área da janela ao lado do rosto está livre; embaixo quando a mão gesticula no alto ou a frase é curta. O texto nunca cobre o rosto.                                                                                                   | REC-03  | 7 blocos no alto, 7 embaixo                                                                                         | Hipótese a testar (uma referência) |
| REG-08 Nada além disso                      | Sem B-roll, zoom animado, emoji, cor, efeito sonoro visível ou CTA. A sobriedade faz parte do estilo.                                                                                                                                                       | —       | Vídeo inteiro                                                                                                       | Ocorrência única                   |

## 5. Composição e identidade

| Elemento          | Observado                                                                                                                                                                                                                                                                                                              | Relação a preservar                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Quadro            | 1080×1920 preto; imagem 1080×938 (proporção ≈1,15:1) centrada na vertical                                                                                                                                                                                                                                              | Faixa central; pretos iguais em cima e embaixo. Nada escrito nos pretos.                                                     |
| Legenda corrida   | Helvetica (família Helvetica / Helvetica Neue) Regular, **≈78 px** (altura-x medida 41 px, ascendente 56 px, traço 6,6 px), espaçamento entre letras apertado (≈−3 %), branca pura (RGB ≈252,251,253), caixa de frase, com pontuação. Sem caixa de fundo, contorno, sombra ou brilho mensurável.                       | Uma linha, centrada um pouco à direita do meio (x≈50–57 % do quadro), linha de base em y≈1156 px (≈71 % da altura da faixa). |
| Bloco de destaque | Mesma fonte. Linhas regulares sempre ≈78 px; palavra-chave em Helvetica Neue **Bold** de **80 a 120 px** conforme o comprimento (ver seção 12). Entrelinha regular→regular ≈68 px (0,87× o corpo); ≈75 px em torno da linha em negrito. Branco puro; dois blocos (B01 e B12) têm um leve tom ciano (RGB ≈221,254,253). | Ver seção 12 (fichas por bloco e regras de layout).                                                                          |

Ao trocar fonte ou texto: recalcular quebras pelas larguras reais; regular fixo, negrito dimensionado pela palavra; entrelinha apertada; palavra-chave sozinha ou quase sozinha na linha.

_Valores desta seção corrigidos na segunda passada (v2): o corpo regular é ≈78 px, não 60–66 px como estimado antes._

## 6. Receitas

### REC-01 — Corte seco com salto de enquadramento

- **Função:** REG-01/02/03. **Evidência:** `ev/cortes_pares.png`, 19 cortes.
- **Fases:** sem entrada/saída; troca em 1 quadro. Áudio contínuo através do corte.
- **Propriedades:** escala muda entre planos — estimada em 10–20 % (não medida com precisão); posição acompanha para manter o rosto no terço esquerdo. Rotação, blur, opacidade: constantes. Zoom dentro do plano: ausente.
- **Origem do salto:** não esclarecido se é reenquadramento na edição ou outra tomada; o ângulo é sempre o mesmo, o que sugere uma câmera só.
- **Implementação sugerida (escolha):** alternar escala 100 % / 112 % / 106 % entre cortes consecutivos, nunca repetindo a mesma escala em dois planos seguidos. Exige bruto com folga (4K ou enquadramento aberto).

### REC-02 — Legenda corrida

- **Função:** REG-04. **Evidência:** `ev/txt_baixo_f378-401.png`, `ev/txt_baixo_f270-301.png`.
- **Unidade:** grupo de 1–3 palavras (≤ ~16 caracteres), uma linha.
- **Entrada / saída:** aparição seca em 1 quadro; sai substituída pelo grupo seguinte, também seca. Sem fade, blur ou movimento (observado em 378–401: "o momento" → "onde o seu" → "personagem").
- **Sincronia:** troca no início da primeira palavra do grupo, com 0–0,1 s de antecipação (ex.: "longo" falado em 9,32 s, na tela em 9,20 s).
- **Variante:** dentro de uma linha maior, as palavras já entram na posição final e a linha não se recentra (ex.: "no" → "no **longo**" → "no **longo** prazo,").
- **Permanência:** 0,2–0,6 s por grupo.

### REC-03 — Bloco de destaque que se monta

- **Função:** REG-05/06/07. **Evidência:** `ev/txt_bloco1_f0-35.png`, `ev/txt_cima_f1150-1185.png`, `ev/f_0160.png`.
- **Unidade:** palavra (ou par de palavras curtas), cada uma na sua posição final; o bloco não se move quando cresce.
- **Entrada de cada palavra — duas variantes medidas nos 17 blocos (seção 12):**
    - **REC-03a, com fade (10 blocos):** opacidade 0→100 % com desfoque que some. Palavra regular: 2–5 quadros (0,07–0,17 s), até 9 em palavra longa. Palavra em negrito: 4–15 quadros (0,13–0,5 s). A duração da entrada do negrito acompanha a duração falada da palavra (≈0,6–1×): "fazendo" 5 q, "negócio" 6 q, "transformando" 8 q, "criatura" 10 q, "cresçam" 13 q, "empreendedor" 15 q. Em 6 das 9 palavras longas medidas o lado esquerdo chega a 50 % de 2 a 6 quadros antes do direito (revelação esquerda→direita); em 3 ("empreendedor", "cresçam", "talentos") o fade é uniforme, vindo de um cinza.
    - **REC-03b, seca (7 blocos: B04, B09, B12, B13, B15, B16, B17):** cada palavra aparece inteira em 1 quadro, na posição final.
    - Não achei regra que explique quando é fade e quando é seca; os últimos blocos do vídeo são quase todos secos. Tratar como escolha de aplicação.
- **Desfoque:** nos primeiros 1–2 quadros a palavra aparece esticada na vertical (rastro vertical), depois nítida. Raio não medido.
- **Deslocamento:** não esclarecido (se houver, é menor que ~10 px).
- **Sincronia (medida):** a entrada começa de 0 a 2 quadros antes do início falado da palavra.
- **Troca dentro do bloco:** em B02→B03 as linhas "você / tem" ficam paradas, somem "não" e "negócio," e entram "um" e "**trabalho.**" no mesmo lugar.
- **Permanência:** o bloco inteiro fica até o fim da oração.
- **Saída:** seca — junto com o corte (11 de 14 blocos) ou substituída pelo próximo texto no mesmo plano. Sem fade de saída.
- **Exceção:** o texto pode atravessar um corte (planos 18→19: "construir" continua e ganha "**empresas**").
- **Implementação sugerida (escolha):** opacidade linear 0→1 em 4 quadros (8 no negrito) + blur 8 px→0 no mesmo tempo, com máscara de revelação esquerda→direita. Comparar com `ev/txt_bloco1_f0-35.png` antes de aprovar.

## 7. B-roll e apoio

Ausente. O apresentador fica na tela do primeiro ao último quadro. Não adicionar inserts por padrão.

## 8. Montagem, câmera e som

- **Montagem:** ver seções 3 e 4. Abre já falando no quadro 0 e com a primeira palavra da legenda no quadro 1–3; fecha seco na última palavra.
- **Câmera:** perfil, do banco do passageiro, plano médio fechado; carro em movimento dá o "fundo vivo" (luzes passando) que substitui efeitos.
- **Som (medido, mistura completa):** −14,7 LUFS integrado, pico −0,2 dBTP, faixa dinâmica 4,2 LU (voz bem comprimida e alta). Piso contínuo em torno de −36 dB nos vãos da fala — compatível com ambiente de carro e/ou trilha suave. Nenhuma batida detectada; cortes não seguem ataques do áudio. **Não esclarecido por escuta:** se existe trilha, qual o clima dela e se há efeitos sonoros. Precisa de confirmação de quem ouvir.

## 9. Aplicação ao bruto (procedimento previsto)

1. Transcrever o bruto com tempo por palavra; escolher as melhores tomadas.
2. Apertar a fala (REG-01): cortar respiros até ≤0,4 s, conferindo início e fim de cada palavra ouvindo.
3. Aplicar salto de enquadramento em cada emenda (REC-01), se o bruto tiver folga.
4. Decidir, oração por oração, corrida (REC-02) ou bloco (REC-03) e a palavra em negrito (REG-06).
5. Posicionar blocos fora do rosto e das mãos (REG-07).
6. Enquadrar em faixa central com pretos — **decisão pendente**: manter a faixa ou usar 9:16 cheio depende do bruto e do gosto da pessoa.
7. Teste curto de 8–10 s antes de fazer o vídeo todo.

## 10. Conferência e evolução

Nada renderizado ainda. Nenhuma correção registrada.

## 11. Pendências

- Ouvir a referência para confirmar trilha/efeitos (seção 8).
- Amplitude real do salto de enquadramento (estimada).
- Raio do desfoque de entrada e se há deslocamento pequeno (REC-03a).
- Regra de quando o bloco entra com fade ou seco (não encontrada).
- Motivo do tom ciano em B01 e B12 (pode ser escolha ou reflexo de efeito; não esclarecido).

## 12. Segunda passada (v2) — letterings bloco a bloco, fontes e layout

**Cobertura:** vídeo inteiro revisto a 5 quadros/s (`ev/mapa5fps_1..4.png`); os 17 blocos medidos palavra a palavra em todos os quadros (`med/medir_blocos.py` → `med/blocos.json`, caixas conferidas em `ev/blocos_caixas.png`). Na primeira passada contei 14 blocos; são **17**.

**Método da curva:** brilho médio dos pixels de cada palavra (máscara do quadro final) normalizado entre mínimo e valor final; t10/t90 = quadros em que passa de 10 % e 90 %. É medida de opacidade aparente; fundo em movimento atrás da palavra contamina alguns valores (marcados "—").

| Bloco | Quadros   | Posição | Texto (negrito em **)                                     | Corpo do negrito   | Entrada                              | Negrito t10→t90                 |
| ----- | --------- | ------- | --------------------------------------------------------- | ------------------ | ------------------------------------ | ------------------------------- |
| B01   | 0–58      | alto    | Se você / tem um / **negócio** / que depende / de você,   | ≈95 px             | fade                                 | — (≈5 q visual)                 |
| B02   | 59–97     | alto    | você não / tem um / **negócio,**                          | ≈80 px             | fade                                 | 79→87 (8 q)                     |
| B03   | 98–123    | alto    | você / tem um / **trabalho.**                             | ≈85 px             | fade (troca no lugar)                | 115→119 (4 q)                   |
| B04   | 124–181   | baixo   | Você só não / **entendeu** / direito isso.                | ≈111 px            | seca                                 | 1 q                             |
| B05   | 207–243   | baixo   | um / **negócio** de / verdade,                            | ≈93 px             | fade                                 | 210→216 (6 q)                   |
| B06   | 271–321   | baixo   | no **longo** prazo, / **substituível.**                   | 78 / ≈88 px        | regulares secas; "substituível" fade | 301→306 (5 q)                   |
| B07   | 466–497   | baixo   | vai se / **transformando.**                               | ≈88 px             | fade                                 | 475→483 (8 q)                   |
| B08   | 590–634   | baixo   | um / **empreendedor** / gestor.                           | ≈91 px             | fade                                 | 594→609 (15 q)                  |
| B09   | 687–725   | baixo   | com os / **temas** de / pessoas.                          | ≈120 px            | seca                                 | 1 q                             |
| B10   | 730–785   | alto    | Você vai / **fazendo** a / meritocracia / interna,        | ≈98 px             | fade                                 | 739→744 (5 q)                   |
| B11   | 832–862   | alto    | talentos / **cresçam,**                                   | ≈100 px            | fade lento uniforme                  | 846→859 (13 q)                  |
| B12   | 907–952   | alto    | tão / **talentosas** / vão saindo.                        | ≈90 px             | seca                                 | 1 q                             |
| B13   | 987–1038  | alto    | vão / surgir pessoas / **melhores** / do que você         | não medido isolado | seca                                 | 1 q                             |
| B14   | 1158–1227 | alto    | que a / **criatura** fica / maior do que o / **criador.** | ≈97 / 100 px       | fade                                 | 1176→1186 (10 q); criador ≈10 q |
| B15   | 1252–1293 | baixo   | essa é / a **beleza** de / empreender,                    | ≈108 px            | seca                                 | 1 q                             |
| B16   | 1297–1357 | baixo   | construir / **empresas** / feitas pra durar,              | ≈97 px             | seca (atravessa o corte 1314)        | 1 q                             |
| B17   | 1358–1397 | baixo   | **independente** / de você.                               | ≈82 px             | seca                                 | 1 q                             |

Corpo do negrito = altura medida do glifo ÷ proporção típica da Helvetica (estimativa a partir de medida; ±5 px).

### Regras de layout observadas

- **Regular fixo, negrito elástico:** o corpo regular não muda (altura-x 41 px em todos os blocos). O negrito vai de 80 px (palavras longas: "independente", "transformando", "substituível") a 120 px ("temas"). Largura da palavra em negrito: 308–651 px (29–60 % do quadro).
- **Bloco no alto:** alinhado à esquerda, borda esquerda em x ≈470–545 px (44–50 % da largura; em B13 e B14 a borda encosta no limite da área medida, x 480, e pode estar alguns pixels mais à esquerda), topo em y 681–761 (20–29 % da altura da faixa). Recuos pequenos e crescentes de linha para linha (ex.: B02: 521 / 528 / 534).
- **Bloco embaixo, em "escadinha":** a primeira linha começa perto da borda esquerda do negrito; a última linha termina perto da borda direita do negrito (ex.: B08: "um" em x 248, "empreendedor" 245–896, "gestor." termina em 886). Centro do conjunto em x 540–620 (50–57 %). Topo y 1060–1116, base até y 1300.
- **Palavra curta colada ao negrito:** artigos e preposições depois do negrito ficam na mesma linha, em regular ("**negócio** de", "**temas** de", "**fazendo** a", "**criatura** fica", "**beleza** de").
- **Negrito inline:** "no **longo** prazo," — negrito no mesmo corpo do regular, dentro da linha.
- **O texto da tela é editado em relação à fala:** "feitas pra durar" (fala: "para"), ordem ajustada em "E é justamente / essa é a beleza".

### Fontes

- **Teste visual** (`ev/fontes_lado_a_lado.png`, `ev/glifos_ref.png`): terminais horizontais em "e", "c", "s", forma do "a", "g", "t" e "r" batem com **Helvetica / Helvetica Neue** (Regular + Bold) e não com Arial (terminais diagonais). A referência tem as letras e as palavras mais juntas do que a fonte sem ajuste: "que depende" mede ≈425 px contra ≈450 px renderizado a 78 px, o que dá espaçamento ≈−3 %.
- **Teste numérico** (`med/teste_fontes.py`, sobreposição de 9 fontes instaladas): inconclusivo — as sobreposições ficaram baixas para todas (0,17–0,52) e não separam as candidatas. Não usar como prova.
- **Conclusão:** família identificada com boa confiança pela forma das letras; corte exato (Helvetica Neue, Neue Haas ou Helvetica Now) não confirmado. Neste computador há `Helvetica.ttf` (Regular) e `HelveticaNeueBold.otf` instaladas, que servem para aplicar.
- **Tratamento:** sem sombra, contorno ou brilho mensurável (o anel de 3–7 px em volta do texto não é mais claro que o fundo distante em nenhum bloco).
- Créditos: medições auxiliares por video-sharingan 0.1.0 (Nikolas Faria, MIT).
