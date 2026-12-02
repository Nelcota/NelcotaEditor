> Estudo do Reel de referência (@juliomulati, 34 s, 60 fps), feito em 19/11/2026. As pastas de evidência citadas (`ref2/...`) ficaram no projeto de origem e não acompanham esta skill. Onde este relatório e `regras-vigentes.md` discordarem, valem as regras vigentes.

# Relatório — Estilo "tela dividida com legenda na emenda"

**Data / versão:** 19/11/2026 · v1 · **Pasta de trabalho:** `_clonador/` · **Situação:** estudo (sem bruto ainda)

## 1. O estilo em linguagem simples

Um Reel de história contada: a tela fica dividida ao meio o tempo todo. Em cima passam as imagens reais do fato (b-roll), embaixo o apresentador conta a história. Exatamente em cima da linha que separa as duas metades fica uma legenda de **uma palavra por vez**, em caixinha branca com letra preta. Duas vezes aparece uma **seta vermelha desenhada** apontando o detalhe importante da imagem. Uma única vez, na frase de virada da história, o apresentador ocupa a **tela inteira** com um zoom lento. Tudo troca em corte seco: não há transição, efeito de cor, nem trilha evidente.

É um estilo simples e rápido de produzir. O que dá trabalho é escolher a imagem certa para cada frase.

- **Uso pretendido:** assumido — Reels 9:16 de história/caso comentado com imagens de arquivo.
- **Identidade inicial:** a da referência (caixa branca, texto preto, seta vermelha), até você informar outra.
- **Escolhas explícitas da pessoa:** fonte da legenda = **Inter** (decidido em 19/11/2026). Peso adotado: SemiBold, o que mais coincidiu no teste e o usado na conferência da legenda.
- **Limitações:** não consigo ouvir o áudio, só medir. Fonte da legenda não identificada (testei 12 fontes instaladas; nenhuma é ela — ver seção 5). A legenda e a seta foram reproduzidas em quadros parados, ainda não em vídeo com bruto.

## 2. Referência e cobertura

| ID     | Arquivo / origem                                                            | Duração, dimensões, fps     | Papel                | Cobertura                                                                           |
| ------ | --------------------------------------------------------------------------- | --------------------------- | -------------------- | ----------------------------------------------------------------------------------- |
| REF-02 | `refs/ref2.mp4` — @juliomulati, instagram.com/reel/DfF4aCFPBna (29/10/2026) | 34,3 s · 1080×1920 · 60 fps | Base única do estilo | Vídeo inteiro mapeado; legenda, setas e trocas de layout conferidas quadro a quadro |

**Método:** Sharingan (cortes, câmera, look, áudio) + transcrição por palavra (`ref2/palavras.json`) + medição própria quadro a quadro de legenda, cortes e setas (`ref2/medir.py` → `ref2/medidas_quadros.json`) + tiras em `ref2/tiras/`. Tempos em segundos do arquivo original a 60 fps.

Obs.: na mesma pasta existe `refs/ref1.mp4` (outro Reel, pedido antes). Ele **não faz parte** deste relatório.

## 3. Inventário de acontecimentos

| ID     | Intervalo   | Fala                                                                                                                                              | O que acontece                                                                                                                                                                   | Receita                 |
| ------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| EVT-01 | 0,00–1,65   | "Essa menina de 12 anos"                                                                                                                          | Split. Em cima: close da menina em entrevista. Seta 1 se desenha em 0,03–0,10 s, saindo do painel do apresentador e apontando para ela. Apresentador aponta para cima com o dedo | REC-01, REC-02, REC-03A |
| EVT-02 | 1,65–4,45   | "evitou um desastre usando apenas uma mão"                                                                                                        | Corte seco do b-roll para o plano aberto da arena; seta some no mesmo corte                                                                                                      | REC-01, REC-04          |
| EVT-03 | 4,45–5,48   | "No Rio Grande do Sul"                                                                                                                            | B-roll: bandeira do RS. Jump cut no apresentador junto                                                                                                                           | REC-04                  |
| EVT-04 | 5,48–6,85   | "durante uma competição"                                                                                                                          | B-roll: cavaleira competindo                                                                                                                                                     | REC-04                  |
| EVT-05 | 6,85–10,60  | "um cavalo se assustou, derrubou a montadora e correu descontrolado"                                                                              | B-roll: cavalo solto correndo (um clipe contínuo de 3,75 s)                                                                                                                      | REC-04                  |
| EVT-06 | 10,60–12,80 | "Enquanto os adultos ao redor entravam em pânico"                                                                                                 | B-roll: adultos agitando os braços. Jump cut no apresentador junto                                                                                                               | REC-04                  |
| EVT-07 | 12,80–15,20 | "Kaila, de apenas 12 anos, não recuou."                                                                                                           | **Apresentador em tela cheia**, plano mais aberto (mesa e mãos), zoom lento para dentro. Legenda continua no mesmo lugar                                                         | REC-05                  |
| EVT-08 | 15,20–24,05 | "Quando o animal passou por ela, ela cravou as mãos na rédea com uma precisão absurda e parou o cavalo. E o detalhe, além dessa coragem absurda," | Volta o split. B-roll longo (8,85 s) do momento principal. Seta 2 se desenha em 17,20–17,33 s na palavra "cravou", **acompanha** a mão/rédea e some em corte seco em 20,20 s     | REC-01, REC-03B, REC-04 |
| EVT-09 | 24,05–26,35 | "ela foi campeã da sua categoria no evento"                                                                                                       | B-roll: outro close da menina em entrevista                                                                                                                                      | REC-04                  |
| EVT-10 | 26,35–30,47 | "No meio do caos, a maioria paralisa, esperando os outros resolverem o problema."                                                                 | B-roll: **repete** a cena da arena (EVT-02)                                                                                                                                      | REC-04                  |
| EVT-11 | 30,47–34,28 | "Mas a força para mudar o rumo das coisas está na sua atitude."                                                                                   | B-roll: **repete** o momento principal (EVT-08). Termina em corte seco, sem tela final nem CTA                                                                                   | REC-04                  |

| Área                    | Estado                   | Observações                                                                                                                                                                |
| ----------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Montagem e ritmo        | observado                | 10 trocas de b-roll em 34 s (planos de 1,0 a 8,85 s; mediana ≈ 2,4 s). Pausas de fala cortadas (jump cuts no apresentador em 4,45 · 10,60 · 16,88 · 21,68 · 24,05 · 30,78) |
| Composição              | observado                | Split 50/50 fixo; emenda em y ≈ 952 px (49,6 %)                                                                                                                            |
| Legenda                 | observado                | 1 palavra por vez, minúscula, sem pontuação, sobre a emenda                                                                                                                |
| Destaques de texto      | ausente                  | Nenhuma palavra colorida, maior ou com lettering especial                                                                                                                  |
| Câmera                  | observado (estimado)     | Zoom lento só na tela cheia; no split, o apresentador alterna dois tamanhos de recorte nos jump cuts                                                                       |
| B-roll                  | observado                | Sempre no painel de cima, nunca em tela cheia                                                                                                                              |
| Transições              | ausente                  | Só corte seco, inclusive split ↔ tela cheia                                                                                                                                |
| Cor / textura / efeitos | ausente no inspecionado  | Sem grão, vinheta, borda ou sombra entre os painéis                                                                                                                        |
| Som                     | não esclarecido em parte | Ver seção 8                                                                                                                                                                |

## 4. Como o estilo escolhe o que fazer

| Regra  | Quando usar / evitar                                                                                                                                                 | Recurso | Evidência                                 | Força               |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------- | ------------------- |
| REG-01 | Cada frase ou oração ganha a imagem que mostra **literalmente** o que está sendo dito (quem, onde, o quê). Trocar a imagem no início da oração                       | REC-04  | EVT-01 a 06, 08, 09                       | recorrente (8 de 8) |
| REG-02 | Na frase de virada, a que afirma a atitude do protagonista, tirar o b-roll e mostrar só o apresentador em tela cheia. Usar uma vez                                   | REC-05  | EVT-07                                    | ocorrência isolada  |
| REG-03 | Seta quando a fala aponta **alguém ou um detalhe específico** dentro da imagem ("essa menina", "cravou as mãos na rédea"). Não usar em plano geral nem em toda troca | REC-03  | EVT-01, EVT-08; 8 outros b-rolls sem seta | recorrente (2 usos) |
| REG-04 | No fechamento reflexivo (a "moral"), não buscar imagem nova: **reusar** as cenas mais fortes já mostradas                                                            | REC-04  | EVT-10, EVT-11                            | ocorrência dupla    |
| REG-05 | O plano do momento principal pode ficar longo (até ~9 s) sem troca; o resto dura 1–4 s                                                                               | REC-04  | EVT-08                                    | ocorrência isolada  |
| REG-06 | Legenda acompanha toda palavra falada, sem hierarquia                                                                                                                | REC-02  | vídeo inteiro                             | recorrente          |

## 5. Composição e identidade

| Elemento                       | Observado                                                                                                                                                                                                                                           | Relação a preservar                                                                                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Painel de cima (b-roll)        | y 0–952 px, largura total, imagem recortada para preencher                                                                                                                                                                                          | Metade superior; assunto centralizado                                                                                                                                                                                       |
| Painel de baixo (apresentador) | y 952–1920 px; rosto e ombros, recorte fechado                                                                                                                                                                                                      | Olhos por volta de 73 % da altura da tela; espaço livre acima da cabeça para a legenda não cobrir o rosto                                                                                                                   |
| Legenda                        | Caixa branca pura, cantos retos, 87 px de altura (y 916–1003), centrada em x = 540; texto preto, sans bold. Quase tudo em minúsculas, mas não é regra fixa: "Grande" aparece com maiúscula e "kaila" sem. Fonte **não identificada** (teste abaixo) | Centro da caixa ≈ 8 px abaixo da emenda; largura acompanha a palavra: respiro lateral de 15 px entre a letra e a borda (medido); letras com 43 px de altura do topo do "d" à base (medido), o que dá corpo ≈ 57 px em Inter |
| Seta                           | Vermelho puro com contorno preto grosso (≈ 8 px), curva, traço que engrossa da cauda à ponta                                                                                                                                                        | Sai de baixo/lado e termina encostada no alvo                                                                                                                                                                               |

Na tela cheia a legenda **não muda de lugar** (continua em y 916–1003), caindo sobre o peito do apresentador.

### Teste de fonte (19/11/2026)

Comparei 8 palavras da legenda original com a mesma palavra renderizada em 12 fontes instaladas nesta máquina, na mesma altura (`ref2/fonte/comparar.py`, folha em `ref2/fonte/comparacao_fontes.png`). "Sobreposição" é quanto da tinta coincide (1,00 = idêntico); "largura" é a largura da palavra em relação ao original.

| Fonte                | Sobreposição | Largura |
| -------------------- | ------------ | ------- |
| Inter SemiBold       | 0,72         | 0,99    |
| Inter Bold           | 0,70         | 1,00    |
| SF Pro Display Bold  | 0,70         | 0,98    |
| Helvetica Now Bold   | 0,62         | 0,96    |
| Gotham Bold          | 0,61         | 1,04    |
| Instagram Sans Bold  | 0,57         | 0,95    |
| Lato Black           | 0,55         | 0,94    |
| Montserrat ExtraBold | 0,53         | 1,07    |
| Poppins Bold         | 0,52         | 1,04    |

- **Nenhuma é a fonte original** (uma fonte igual passaria de 0,9). O "G" com esporão, o "t" de topo inclinado e o "a" do original não batem com nenhuma delas.
- **Melhor substituta instalada: Inter SemiBold ou Bold.** A largura das palavras fica a 1 % do original; o peso do original está entre os dois.
- **Montserrat não serve bem:** 7 % mais larga e mais pesada (só havia a ExtraBold para testar).
- **Proxima Nova e Metropolis não foram testadas:** não estão instaladas aqui. Proxima Nova continua sendo o palpite visual, sem confirmação.

## 6. Receitas

### REC-01 — Tela dividida

Dois vídeos empilhados, cada um recortado para 1080×~960. Sem linha, borda ou sombra na emenda. Entra e sai por corte seco. Constante do início ao fim, exceto em REC-05.

### REC-02 — Legenda de uma palavra na emenda

- **Unidade:** 1 palavra por caixa (números em algarismo: "12"). Minúsculas, sem pontuação.
- **Entrada (medido):** a caixa e o texto nascem espremidos na horizontal e abrem em 3 quadros a 60 fps (≈ 0,05 s): largura 80 % → 97 % → 100 %. A altura não muda. Ex.: "enquanto" 235 → 285 → 295 px em 10,600–10,633 s (`tiras/legenda_pop.png`). Sem fade, sem blur.
- **Permanência:** parada. Dura a palavra.
- **Saída:** corte seco para a próxima palavra.
- **Pausas:** some nas pausas de fala (13 vazios medidos, de 0,03 a 0,40 s).
- **Sincronia:** entra no começo da palavra; quando há corte de b-roll, a palavra nova entra no mesmo quadro do corte.
- **Implementação sugerida:** `scaleX` 0,8 → 1 em 0,05 s com ease-out, pivô no centro. A curva exata é escolha de implementação (só há 3 amostras). Há variação entre palavras: "descontrolado" entrou em 2 quadros (93 % → 100 %).
- **Conferência (19/11/2026):** reproduzida em Inter SemiBold sobre os quadros originais de "descontrolado" (`ref2/teste/legenda_orig_vs_minha.png`). Caixa, posição e largura coincidem (406 px contra 402 px de palavra). A diferença visível é só o desenho das letras, por causa da fonte.

### REC-03 — Seta vermelha desenhada

- **Entrada (medido):** o traço se desenha da cauda até a ponta, e a cabeça da seta aparece por último. Variante A (EVT-01): 5 quadros (0,08 s), velocidade constante — parte visível a cada quadro: 4 %, 33 %, 56 %, 76 %, 96 %, 100 %. Variante B (EVT-08): ≈ 8 quadros, 0,13 s.
- **Permanência:** A fica parada (1,55 s). B **acompanha o alvo** em movimento por 2,9 s (rastreada na imagem).
- **Saída:** corte seco — A junto com a troca do b-roll; B no meio do plano, quando a ação apontada termina.
- **Posição:** A cruza a emenda (nasce no painel do apresentador e sobe até a imagem), reforçando o dedo dele apontando. B fica toda dentro do b-roll.
- **Não esclarecido:** se é um PNG/sticker pronto com revelação por máscara ou traço vetorial.
- **Conferência (19/11/2026):** desenhei uma seta própria e revelei ao longo do caminho com as porcentagens medidas (`ref2/teste/reproduzir.py`, folha `ref2/teste/seta_orig_vs_minha.png`). O **modo de entrada** fica igual ao original. O **desenho** da minha seta é aproximado: haste mais grossa, cabeça mais estreita e cauda uns 40 px mais baixa. Para o vídeo final a seta precisa ser redesenhada com mais cuidado ou trocada por um PNG.

### REC-04 — B-roll no painel de cima

Vídeo real do fato, recortado para preencher o painel, sem tratamento de cor aparente. Troca em corte seco no início da oração. Movimento só o do próprio material (não há zoom ou pan adicionados que eu consiga separar). Qualidade varia (material de TV e de celular), e isso é aceito pelo estilo.

### REC-05 — Apresentador em tela cheia com zoom lento

- Corte seco para o plano original, mais aberto (mesa e mãos visíveis), por 2,4 s.
- Zoom para dentro contínuo, sem parar: **≈ +12 % no total (escala 1,00 → 1,12), ≈ 5 %/s, linear** (medido em 19/11/2026). Método: posição do topo, da base e da borda direita do abajur ao fundo nos 144 quadros (`ref2/zoom/zoom_medidas.json`); duas contas independentes deram 4,7 %/s e 5,3 %/s, e a reta erra no máximo 1 %. Já começa em movimento no corte e não desacelera.
- Pivô: centro da tela (calculado em x ≈ 510–540, y ≈ 980).
- Limite: não dá para separar zoom de edição de zoom da câmera real; o resultado visual é o mesmo. A medida anterior (+9 %, 4 %/s) estava subestimada.
- Volta ao split por corte seco.

## 7. B-roll

| Função              | Conteúdo                         | Duração        | Tratamento                |
| ------------------- | -------------------------------- | -------------- | ------------------------- |
| Apresentar a pessoa | Close em entrevista              | 1,65 s / 2,3 s | Seta na 1ª vez            |
| Situar o lugar      | Símbolo literal (bandeira)       | 1,0 s          | —                         |
| Mostrar o problema  | Ação real em plano aberto        | 2,2–3,75 s     | —                         |
| Momento principal   | A ação decisiva, plano contínuo  | 8,85 s         | Seta rastreada no detalhe |
| Moral da história   | Reuso das duas cenas mais fortes | ≈ 4 s cada     | —                         |

**Para material novo:** precisa ser imagem real e literal do que a frase diz. Imagem genérica de banco ou metáfora descaracteriza. Origem dos clipes da referência: não esclarecida (aparência de reportagem de TV e vídeo de celular).

## 8. Montagem, câmera e som

- **Montagem:** fala corrida, pausas cortadas. No split, o apresentador alterna entre dois tamanhos de recorte (diferença ≈ 5–6 %, estimada) a cada jump cut, o que disfarça a emenda.
- **Câmera:** parada no split; zoom lento só em REC-05.
- **Som (medido na mixagem, não ouvido):**
    - Voz é a camada dominante (≈ −15 dBFS RMS).
    - **Sem trilha contínua detectável:** nas pausas o nível cai a ≈ −40 dBFS.
    - **Sem efeito sonoro detectável** nos cortes nem na entrada das setas (nenhum pico nesses instantes).
    - **Não esclarecido:** entre ≈ 2,6 e 9 s há uma camada extra de som (visível no espectro, `tiras/espectro.png`). Pode ser o som original do b-roll, um efeito ou um trecho de trilha. Precisa de alguém ouvindo.

## 9. Aplicação ao bruto (procedimento previsto)

1. Transcrever o bruto e cortar as pausas.
2. Dividir o roteiro em orações e, para cada uma, definir a imagem literal (REG-01). Buscar esse material é a etapa mais demorada.
3. Escolher a frase de virada para a tela cheia (REG-02) e 1–2 detalhes para seta (REG-03).
4. Montar split + legenda palavra a palavra + setas.
5. Teste curto de ~8 s antes do vídeo todo.

O bruto precisa de folga acima da cabeça do apresentador e resolução para dois recortes (fechado no split, aberto na tela cheia).

## 10. Pendências

- Ouvir o trecho 2,6–9 s para identificar a camada extra de som.
- Fonte da legenda: original não identificada; Proxima Nova e Metropolis não testadas (não instaladas). Substituta medida: Inter SemiBold/Bold.
- Seta: o desenho reproduzido é aproximado; só o modo de entrada foi conferido. A variante B (seta que acompanha o alvo) não foi reproduzida.
- Legenda e seta foram conferidas em quadros parados, não em vídeo renderizado. Tela dividida, b-roll e tela cheia com zoom só podem ser conferidos com um bruto.
- Jump cuts do apresentador: diferença de recorte ainda estimada (≈ 5–6 %).

## 11. Anexos

- `ref2/analysis.json`, `ref2/brief.md` — Sharingan (Nikolas Faria, MIT)
- `ref2/sheets/overview.png`, `ref2/sheets/shots.png` — visão geral
- `ref2/palavras.json` — transcrição por palavra (a última palavra de 26,2 s foi transcrita errada; a legenda do vídeo mostra "evento")
- `ref2/medidas_quadros.json` — legenda, cortes e setas por quadro
- `ref2/tiras/` — abertura, seta 1 e 2 (entrada, percurso, saída), pop da legenda, trocas split ↔ cheio, zoom, espectro
- `ref2/fonte/` — teste de fontes (amostras, script e folha de comparação)
- `ref2/zoom/` — medida do zoom da tela cheia
- `ref2/teste/` — reprodução da legenda e da seta ao lado do original
