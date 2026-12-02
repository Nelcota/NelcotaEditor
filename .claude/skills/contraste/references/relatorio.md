> **Nota do pacote:** este é o estudo da referência original, como foi escrito na análise. Os caminhos de arquivos citados (`refs/`, `ref1/…`) eram da pasta de trabalho e não fazem parte deste pacote. A identidade e algumas medidas foram trocadas depois a pedido do cliente: o que vale hoje está em `regras-vigentes.md`, `receitas.md` e `identidade.md`.

# Relatório — Estilo "Quiz de dois botões"

**Data / versão:** 19/11/2026 · v2 (voo rastreado nas 7 trocas, inventário das 7 ilustrações, comparação de fontes, print do perfil medido) · **Pasta de trabalho:** `_clonador/` · **Situação:** estudo (sem bruto ainda)

## 1. O estilo em linguagem simples

É um quiz gravado em plano único. A pergunta fica fixa no alto numa tarja vermelha ("DE QUEM É A CASA?"), e dois botões coloridos ficam fixos sobre o peito da apresentadora: **Dono** (azul) e **Morador** (laranja). Para cada caso que ela conta, aparece uma ilustração pequena em estilo adesivo, abaixo dos botões, resumindo a situação. Quando ela termina de explicar, a ilustração **voa para dentro do botão da resposta certa**, o botão **dá um pulso** e a ilustração do próximo caso aparece. São 7 casos em 40 s; no fim os botões somem, a imagem aproxima e entra um print do perfil para o "me segue".

O que torna reconhecível: interface fixa o vídeo inteiro, uma única animação repetida com disciplina, zero legenda, zero música, zero efeito sonoro. A edição é discreta de propósito; o ritmo vem do roteiro (caso → veredito → justificativa).

- **Uso pretendido:** Reels 9:16 de profissional explicando regra por casos de "A ou B" (assumido; a pessoa pediu só a análise).
- **Identidade inicial:** a da referência (vermelho/azul/laranja, serifa gorda).
- **Escolhas explícitas da pessoa:** nenhuma ainda.
- **Limitações:** fonte provável, não confirmada (ver seção 5); cortes de respiro com câmera parada não são detectáveis com segurança; o áudio foi medido, não ouvido por uma pessoa.

## 2. Referência e cobertura

| ID     | Origem                                                                                  | Duração, dimensões, fps               | Papel                | Cobertura                                                                                                            |
| ------ | --------------------------------------------------------------------------------------- | ------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| REF-01 | `refs/ref1.mp4` · Instagram @thaissantanaadv, reel DfYMxvyu9_n, publicado em 05/11/2026 | 45,4 s · 1080×1920 · 30 fps constante | Base única do estilo | Vídeo inteiro mapeado; as 7 trocas medidas quadro a quadro; 2 trocas vistas em tira completa (caso 1→2 e caso 7→CTA) |

**Método:** folha geral de 35 quadros; tiras de quadros consecutivos em 0,0 s, 2,2 s, 5,9 s, 39,3 s, 40,0 s e 42,8 s; medição automática, em todos os 1.363 quadros, da largura dos botões (pulso), da presença da ilustração e de mudança de fundo (cortes); transcrição com tempos por palavra; nível do áudio em janelas de 50–100 ms. Arquivos em `ref1/tiras/` e `ref1/medidas/`.

**Correção da transcrição:** o transcritor escreveu "aos campeão"; a palavra é **usucapião**.

## 3. Inventário de acontecimentos

| ID      | Intervalo     | Fala                                     | O que muda na tela                                                                                | Receita                |
| ------- | ------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------- |
| EVT-001 | 0,00 s        | "Paga aluguel há 20 anos na mesma casa." | Tudo já está na tela no quadro zero: tarja, botões e ilustração 1. Sem animação de abertura.      | REC-01, REC-02         |
| EVT-002 | 2,40 s        | "Dono."                                  | Nada muda na tela quando ela dá o veredito.                                                       | —                      |
| EVT-003 | 5,87–6,70 s   | fim de "...não tem direito a usucapião"  | Ilustração 1 voa para o botão Dono; botão pulsa (6,40–6,70); ilustração 2 entra (6,53–6,67)       | REC-03, REC-04, REC-05 |
| EVT-004 | 11,6–12,6 s   | fim de "...caso clássico de usucapião"   | Voa para Morador; pulso 12,10–12,40; ilustração 3 entra 12,47                                     | idem                   |
| EVT-005 | 16,0–17,2 s   | fim de "...não é morar como dono"        | Voa para Dono; pulso 16,50–16,80; ilustração 4 entra 17,07                                        | idem                   |
| EVT-006 | 21,8–22,7 s   | fim de "...é dele"                       | Voa para Morador; pulso 22,30–22,60; ilustração 5 entra 22,60                                     | idem                   |
| EVT-007 | 28,3–29,2 s   | fim de "...por mais de 30 anos"          | Voa para Dono; pulso 28,70–29,00; ilustração 6 entra 29,13                                        | idem                   |
| EVT-008 | 34,8–35,9 s   | fim de "...e é mais rápido"              | Voa para Morador; pulso 35,40–35,70; ilustração 7 entra 35,77                                     | idem                   |
| EVT-009 | 39,5–40,27 s  | fim de "...não tem direito nenhum"       | Ilustração 7 voa para Dono; em vez do pulso, os dois botões crescem um pouco e somem em 8 quadros | REC-06                 |
| EVT-010 | 40,30 s       | "A sua casa pode não ser sua..."         | Corte seco com aproximação da imagem; só a tarja vermelha continua                                | REC-07                 |
| EVT-011 | 42,80–43,03 s | "Me segue aqui..."                       | Print do perfil do Instagram entra no terço de baixo e fica até o fim                             | REC-08                 |

Tempos de pulso e de entrada: medidos. **Início do voo, medido por rastreio nas 7 trocas** (primeiro quadro em que a ilustração sai do lugar): 5,77 s · 11,47 s · 15,93 s · 21,67 s · 28,07 s · 34,80 s · 39,40 s. Esses valores substituem os inícios aproximados da tabela acima.

Relação com a fala (medida): o voo começa de 0,05 a 0,5 s **antes** do início da última palavra da justificativa, e o pulso começa entre 0 e 0,15 s **depois** que a voz para. Na prática: marcar o pulso no fim da voz e começar o voo 0,6 s antes.

| Área                  | Estado                         | Observação                                                                                                                          |
| --------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Montagem              | observado                      | 1 corte de imagem no vídeo todo (40,30 s). Respiros entre casos de 0,3–0,5 s. Cortes de respiro com câmera parada: não esclarecido. |
| Composição            | observado                      | Três faixas fixas: pergunta no alto, rosto no meio, botões + ilustração no peito.                                                   |
| Tipografia e legendas | observado                      | Só 3 textos fixos. **Sem legenda de fala.**                                                                                         |
| Movimento             | observado                      | Só o ciclo voo → pulso → entrada. Ilustração parada durante a fala. Câmera fixa.                                                    |
| Inserts               | observado                      | Ilustrações vetoriais em vez de b-roll; print de perfil no CTA.                                                                     |
| Transições            | observado                      | Corte seco único. Sem efeitos de transição.                                                                                         |
| Cor e textura         | ausente no trecho inspecionado | Sem grão, vinheta, filtro ou moldura visíveis; imagem natural de celular.                                                           |
| Som                   | observado (medido)             | Só voz. Sem trilha e sem efeito sonoro: nos respiros o áudio cai para −50 a −64 dB, inclusive no instante do pulso.                 |

## 4. Como o estilo escolhe o que fazer

| Regra                                           | Quando usar / evitar                                                                                           | Recurso                                          | Evidência     | Força                                       |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------- | ------------------------------------------- |
| REG-01 Formato                                  | Conteúdo que cabe em "é A ou é B?" repetido em vários casos curtos. Evitar se a resposta precisa de "depende". | Tarja com a pergunta + 2 botões com as respostas | Vídeo inteiro | ocorrência única (1 vídeo)                  |
| REG-02 Estrutura do caso                        | Caso em 1 frase (2–3 s) → veredito em 1 palavra → justificativa em 1 frase (2–4 s). Caso inteiro: 4,4 a 6,7 s. | Roteiro, não edição                              | 7/7 casos     | recorrente                                  |
| REG-03 Uma ilustração por caso                  | Entra na primeira palavra do caso (±0,1 s) e fica parada até o fim da justificativa.                           | REC-02, REC-05                                   | 6/6 entradas  | recorrente                                  |
| REG-04 A resposta se revela na voz, não na tela | Quando ela diz "Dono"/"Morador", a tela não reage. A confirmação visual vem só no fim da justificativa.        | REC-03, REC-04                                   | 7/7 casos     | recorrente                                  |
| REG-05 Voo no fim da frase                      | O voo começa na última palavra da justificativa; o pulso cai no silêncio logo depois.                          | REC-03, REC-04                                   | 6/6           | recorrente                                  |
| REG-06 Alternar respostas                       | Dono, Morador, Dono, Morador... nunca duas iguais seguidas.                                                    | Roteiro                                          | 7/7           | recorrente neste vídeo; hipótese como regra |
| REG-07 Sair do quiz no CTA                      | Na frase de fechamento a interface some e a imagem aproxima; a pergunta do alto continua.                      | REC-06, REC-07                                   | 1 ocorrência  | isolada                                     |
| REG-08 Mostrar o perfil no "me segue"           | Print do perfil entra junto com a frase de seguir.                                                             | REC-08                                           | 1 ocorrência  | isolada                                     |
| REG-09 Sem legenda, trilha e SFX                | Manter limpo.                                                                                                  | —                                                | vídeo inteiro | recorrente                                  |

## 5. Composição e identidade (1080×1920)

| Elemento                            | Observado                                                                                                                                                                                                                                      | Relação a preservar                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Tarja da pergunta                   | Caixa 856×152 px em x 112–968, y 244–396 (centralizada, 12,7%–20,6% da altura). Vermelho `#FD1A25`, cantos arredondados (~22 px, estimado). Texto branco em caixa alta, altura das letras 69 px (45% da caixa), largura do texto 80% da caixa. | Uma linha só; fica acima da cabeça, sem encostar no cabelo.                                           |
| Botão esquerdo                      | 376×204 px, x 94–470, y 996–1200 (51,9%–62,5%). Azul `#156BD7`. Texto branco, inicial maiúscula, altura ~47 px.                                                                                                                                | Dois botões do mesmo tamanho, na linha dos ombros, 141 px entre eles; o rosto fica livre acima.       |
| Botão direito                       | 376×204 px, x 611–987, mesma altura. Laranja `#FC9B09`.                                                                                                                                                                                        | Cores opostas e bem saturadas, uma por resposta.                                                      |
| Ilustração                          | Os 7 conjuntos ocupam quase a mesma área: 430–445 px de largura (≈ 40% da tela) por 305–355 px de altura, entre x 320–760 e y 1320–1670 (69%–87% da altura), sobre o tronco.                                                                   | Sempre abaixo dos botões, nunca sobre o rosto. Fica **na frente** das mãos (as mãos passam por trás). |
| Fonte da pergunta e dos botões      | Serifa gorda arredondada, a mesma nos três textos. **Provável: Caprasimo** (Google Fonts, gratuita); segunda opção Cooper Black. Não confirmada.                                                                                               | Uma família só; a pergunta em maiúsculas, as respostas com inicial maiúscula.                         |
| Fonte das etiquetas das ilustrações | Sem serifa, negrito, larga, em maiúsculas. Parece DejaVu Sans Bold (parecida: Verdana Bold). Só comparação visual.                                                                                                                             | Bem menor que os botões (altura de letra ~14–18 px); serve de rótulo, não de leitura principal.       |
| Print do perfil                     | Cartão 800×538 px, x 140–940, y 1000–1538 (74% da largura; 52%–80% da altura), cor `#0B0E15`, cantos ~30 px. Medido.                                                                                                                           | Ocupa o lugar onde estavam botões e ilustração; o rosto continua livre acima.                         |

**Como a fonte foi comparada:** renderizei "DE QUEM É A CASA?", "Dono" e "Morador" em 36 fontes (22 do Google Fonts e 14 do Windows) e comparei com as letras do vídeo por sobreposição e lado a lado (`ref1/medidas/fontes_lado_a_lado.png`). Em "Dono", a Caprasimo teve a maior sobreposição de todas (87%), seguida de Cooper Black (86%) e Alfa Slab One (86%). No olho, a Caprasimo é a que repete o "r" com gota, o "a" e o "Q" do vídeo; a Cooper Black tem as serifas mais moles. Descartadas: Playfair Display Black, Rozha One e Abril Fatface (contraste alto demais), que eu tinha citado na v1. Na pergunta em maiúsculas nenhuma fonte passou de 61% de sobreposição, porque o espaçamento entre letras do vídeo é mais apertado; por isso fica como provável.

**Estilo das ilustrações (inserts):** vetor chapado tipo adesivo: preenchimento liso, contorno escuro fino (~3 px) e borda branca por fora (~5 px), sem sombra e sem degradê. Origem dos desenhos: não esclarecida.

Inventário das 7 (folha em `ref1/ilus/folha_7_ilustracoes.png`):

| Caso | Fala                             | Peças                                                                                                                | Etiquetas (texto exato)                                                                    | Cor da casa                       |
| ---- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------- |
| 1    | Paga aluguel há 20 anos          | Calendário inclinado, casa, 3 notas de dinheiro em arco entre dois bonecos (um de laranja, um de boné e azul-escuro) | "ALUGUEL" + "20" no calendário; "INQUILINO" (laranja); "DONO" (azul)                       | Telhado azul                      |
| 2    | Contrato de gaveta               | Cômoda de 2 gavetas com folha de contrato assinada em cima, casa, calendário                                         | "CONTRATO de gaveta" na folha; "MORA COMO DONO" (laranja); "MORA HÁ" + "15+" no calendário | Telhado laranja                   |
| 3    | De favor na casa da sogra        | Casa, balão de fala, boneco com mala, senhora na cadeira de balanço com xícara                                       | "CASA DA SOGRA" (roxo); "Só um tempinho..." no balão; "DE FAVOR" (cinza)                   | Telhado roxo                      |
| 4    | Dono sumiu, ele reformou         | Casa com 3 brilhos, rolo de pintura, calendário, silhueta tracejada com "?" (o dono ausente)                         | "MORA HÁ" + "20"; "NINGUÉM RECLAMOU" (laranja)                                             | Telhado verde, parede verde-clara |
| 5    | Terreno da prefeitura            | Calendário, casa pequena, X vermelho, prédio com colunas e bandeira verde                                            | "MORA HÁ" + "30"; "PREFEITURA" no prédio; "TERRENO PÚBLICO" (branca com letra vermelha)    | Telhado vermelho                  |
| 6    | Largou a casa, ela ficou pagando | Casa, mulher na frente, papel de contas, homem saindo com mala e traços de movimento                                 | "ABANDONO DO LAR" (laranja); "CONTAS PAGAS ✓"                                              | Telhado vermelho                  |
| 7    | Ocupou casa vazia mês passado    | Casa cinza de janelas escuras (vazia), boneco na porta, calendário, ampulheta                                        | "OCUPOU" + "1 mês"; "SEM TEMPO DE POSSE" (azul)                                            | Cinza                             |

Padrões que se repetem: sempre há **uma casa** como peça central e ela muda de cor a cada caso; o **tempo** aparece em 6 dos 7 (calendário com número, ou ampulheta); cada conjunto tem **1 a 3 etiquetas** em forma de pílula colorida com borda branca; a etiqueta principal resume o motivo jurídico em 2–3 palavras; personagens só entram quando há relação entre pessoas (casos 1, 3, 6, 7). Peças levemente inclinadas (calendário, contrato) quebram a rigidez. As cores das etiquetas reaproveitam o laranja e o azul dos botões.

## 6. Receitas

**REC-01 — Interface fixa.** Tarja e botões presentes do quadro 0 até 40,0 s, sem entrada animada, sem sombra perceptível, 100% opacos, por cima do vídeo.

**REC-02 — Ilustração em repouso.** Parada (sem balanço nem pulsação) do fim da entrada até o início do voo.

**REC-03 — Voo para o botão** (t=0: primeiro quadro em movimento; 18–19 quadros, 0,6 s). Rastreado nas 7 trocas, mesmo comportamento em todas (`ref1/medidas/voo.json`).

| Propriedade      | Valores                                                                                                                                                                                                                | Origem                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Destino          | Centro exato do botão da resposta: (280, 1096) para o esquerdo, (800, 1096) para o direito                                                                                                                             | medido                                                              |
| Curva de posição | Acelera e desacelera (ease-in-out). Subida por quadro na troca 2, em px: 4 · 8 · 14 · 21 · 29 · 32 · 38 · 40 · 40 · 40 · 34 · 30 · 25 · 19 · 12 · 10. Acelera em ~7 quadros, mantém ~40 px/quadro por 3–4, freia em ~7 | medido                                                              |
| Trajetória       | Levemente curva: sobe mais depressa do que anda de lado (na metade da subida fez só ~30–45% do deslocamento lateral)                                                                                                   | medido; o encolhimento pode influenciar o centro rastreado          |
| Escala           | Encolhe junto com o avanço, quase em linha reta com o progresso: 1,0 → 0,69 na metade → 0,42 a 90% do caminho → ~0,35 na chegada                                                                                       | medido pela largura                                                 |
| Opacidade        | 100% durante quase todo o voo; some nos últimos ~4 quadros, já sobre o botão                                                                                                                                           | medido indiretamente (a área visível cai mais rápido que a largura) |
| Rotação          | Inclina alguns graus para o lado do destino                                                                                                                                                                            | estimado em tira                                                    |
| Camada           | Passa **na frente** do botão                                                                                                                                                                                           | observado                                                           |
| Desfoque         | Não esclarecido (não se vê rastro nítido)                                                                                                                                                                              | —                                                                   |
| Encadeamento     | O pulso (REC-04) começa 17 a 20 quadros depois do início do voo, no quadro seguinte ao sumiço                                                                                                                          | medido nas 6 trocas com pulso                                       |

**REC-04 — Pulso do botão** (medido nos 6 casos, mesma curva em todos; t=0 = primeiro quadro maior)
Escala por quadro: 1,06 · 1,09 · 1,12 · 1,135 · 1,135 · 1,125 · 1,105 · 1,08 · 1,04 · volta a 1,00. Total 9 quadros (0,30 s), pico de **+13,5%** no 4º–5º quadro, pivô no centro do botão. Começa no quadro em que a ilustração termina de sumir. Só o botão da resposta pulsa.

**REC-05 — Entrada da ilustração.** O conjunto inteiro entra como um bloco só (as peças não entram uma a uma). Opacidade 0 → 100% em 4 quadros (0,13 s; medido nas 6 entradas: quadros 196–200, 374–377, 512–515, 678–681, 874–877, 1073–1076). Escala: nasce menor (~0,9, estimado), passa do tamanho final até **+6%** logo que fica opaca e assenta em 1,0 nos ~5 quadros seguintes (medido em duas entradas: 1,05 · 1,06 · 1,05 · 1,03 · 1,01). Sem deslocamento: nasce no lugar. Gatilho: primeira palavra do caso seguinte (±0,1 s). Pode sobrepor o fim do pulso.

**REC-06 — Saída da interface.** Após o último voo, os dois botões crescem levemente e vão de 100% a 0% em 8 quadros (40,00–40,27 s). A ilustração não é reposta.

**REC-07 — Aproximação no CTA.** Corte seco em 40,30 s para o mesmo plano ampliado (~1,25×, estimado), rosto mais centralizado. A tarja vermelha não muda de tamanho nem de lugar: o zoom é só no vídeo.

**REC-08 — Print do perfil.** Entra em 42,80 s. Opacidade 0 → 100% em ~5 quadros (42,80–42,93 s, estimado pelo escurecimento). Ao mesmo tempo sobe: a borda de cima vai de y 1014 a y 1000 entre 42,90 e 43,07 s (14 px medidos; o começo da subida fica escondido pelo fade), freando no fim. Total ~8 quadros. Fica até o último quadro; sem saída. O print é do modo escuro do Instagram, recortado só no cabeçalho e na bio.

Conferência das receitas: pendente (nada foi reproduzido ainda).

## 7. Montagem, câmera e som

- **Montagem:** 7 casos em 40,3 s (média 5,8 s por caso) + CTA de 5,1 s. Abre direto no primeiro caso, sem apresentação.
- **Câmera:** fixa, plano médio sentado, levemente de baixo. Deriva medida praticamente nula (0,02% da largura/s). Um único reenquadramento na edição (REC-07).
- **Som:** voz limpa em primeiro plano (−16,8 dB RMS na mistura). Sem trilha e sem efeitos; o silêncio muito fundo entre frases sugere redução de ruído ou gate (hipótese).

## 8. Aplicação ao bruto

Ainda sem bruto. Ao receber: transcrever, separar os casos, definir a pergunta e os dois rótulos, produzir uma ilustração por caso no mesmo estilo de adesivo e montar o ciclo REC-05 → REC-02 → REC-03 → REC-04 nos tempos da fala.

## 9. Pendências

- Fonte: Caprasimo é provável, não confirmada. Confirma-se num teste de render sobre o vídeo.
- Rotação da ilustração no voo e escala inicial da entrada: estimadas, não medidas.
- Raio dos cantos da tarja e dos botões: estimado.
- Se há cortes de respiro na fala (câmera parada esconde).
- Confirmação auditiva de que não há SFX baixinho (a medição indica que não).
- Origem das ilustrações (banco, feitas à mão ou geradas).

Medições automáticas auxiliares: `ref1/analysis.json` e `ref1/brief.md` (video-sharingan, de Nikolas Faria, MIT). A detecção automática apontou 1 plano; a conferência visual encontrou o corte de 40,30 s, que prevalece.
