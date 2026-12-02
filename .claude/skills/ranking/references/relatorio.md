# Relatório — Estilo "Ranking na estante"

**Data / versão:** 19/11/2026 · v2 (fontes e pops conferidos) · **Situação:** estudo da referência, feito antes da aplicação. As evidências citadas (`evid/...`) ficaram no projeto original e não acompanham a skill.

## 1. O estilo em linguagem simples

É um vídeo de **ranking ao vivo**: alguém fora de quadro fala o nome de uma ferramenta, o logo dela aparece num card no peito do apresentador, ele pensa e dá uma nota de 1 a 10. No instante em que ele fala o número, o card some e o logo "cai" na casa daquele número, numa grade 1–10 que fica o vídeo inteiro no alto da tela. O espectador fica até o fim para ver a grade completar e descobrir quem leva o 1.

A edição é **simples de propósito**: câmera parada, sem zoom, sem B-roll, sem trilha perceptível, sem animação de texto. Só quatro camadas: grade, card do logo, legenda pequena e uma headline amarela fixa. O único movimento do vídeo inteiro é o "pop" do card (3 quadros), idêntico nas 10 vezes.

- **Uso pretendido:** Reel 9:16 de ranking/tier list com talking head (assumido; a pessoa ainda não informou o conteúdo dela).
- **Identidade inicial:** a da referência (amarelo + preto + branco), até a pessoa fornecer outra.
- **Escolhas explícitas da pessoa:** nenhuma ainda.
- **Limitações:** não ouvi o áudio; música e efeitos sonoros foram avaliados só por medição de volume (ver seção 8). Fontes: comparadas contra 117 arquivos instaladas, sem identificação exata (ver seção 5). Uma única referência: regras são hipóteses deste vídeo, não leis do estilo.

## 2. Referência e cobertura

| ID     | Origem                                                                                      | Duração, dimensões, fps                | Papel      | Cobertura                                                                                                                                                              |
| ------ | ------------------------------------------------------------------------------------------- | -------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REF-01 | `refs/ref1.mp4` · instagram.com/reel/DYIeg-Xpdw1 · @rony (Rony Meisler), post de 09/05/2026 | 133,4 s · 1080×1920 · 30 fps constante | base única | vídeo inteiro a 1 quadro/s; quadro a quadro em 0–2 s, 125–133 s e nas trocas card→grade; medição automática de todos os 4002 quadros para card, casas, legenda e fundo |

**Método:** visão geral (`evid/geral_1.jpg`, `geral_2.jpg`), tiras quadro a quadro (`evid/tira_abertura.png`, `card_entrada.png`, `slot10.png`, `cta.png`, `cta_entrada.png`, `headline_saida.png`), medição de geometria e cor (`evid/q_104.png`, `grade_zoom.png`, `texto_zoom.png`), detecção de presença do card e do preenchimento das casas (`evid/eventos.json`), trocas de legenda (`evid/legendas.json`), rastreio do fundo quadro a quadro, transcrição com tempo por palavra (`ref1_palavras.json`, modelo small — contém erros de nomes; as legendas queimadas no vídeo são a fonte mais confiável do texto).

A Sharingan foi iniciada mas não concluiu (o computador reiniciou); a parte dela que importava (cortes de plano e câmera) foi refeita com medição própria.

## 3. Inventário de acontecimentos

Estrutura do vídeo: **10 rodadas iguais + encerramento**. Cada rodada tem três tempos.

| Tempo da rodada  | O que acontece                                                                                              | Receita |
| ---------------- | ----------------------------------------------------------------------------------------------------------- | ------- |
| A. Pergunta      | Voz fora de quadro diz o nome. Card do logo aparece no peito. **Legenda some** (o card ocupa o lugar dela). | REC-02  |
| B. Veredito      | Ele fala o número. No mesmo quadro: card some, logo aparece na casa, legenda volta com o número ("Dez,").   | REC-03  |
| C. Justificativa | Ele explica. Só legenda trocando. Grade e headline paradas.                                                 | REC-04  |

Tempos medidos (segundos; card = presença do card no peito):

| #   | Ferramenta (pelo logo/legenda)                                                                | Card entra | Card sai = casa preenche | Card no ar | Casa |
| --- | --------------------------------------------------------------------------------------------- | ---------- | ------------------------ | ---------- | ---- |
| 1   | ChatGPT                                                                                       | 0,07       | 1,07                     | 1,00       | 10   |
| 2   | Gamma                                                                                         | 7,77       | 8,20                     | 0,43       | 4    |
| 3   | ElevenLabs                                                                                    | 14,23      | 17,50                    | 3,27       | 7    |
| 4   | Gemini                                                                                        | 25,40      | 26,40                    | 1,00       | 9    |
| 5   | Manus                                                                                         | 31,53      | 33,67                    | 2,13       | 8    |
| 6   | Perplexity                                                                                    | 42,77      | 44,10                    | 1,33       | 2    |
| 7   | NotebookLM (provável: logo de arcos + fala "melhor ferramenta de IA pra estudar")             | 52,50      | 53,37                    | 0,87       | 3    |
| 8   | OpenClaw (provável: mascote vermelho + transcrição "cláu" + "assistente pessoal no WhatsApp") | 65,60      | 66,93                    | 1,33       | 5    |
| 9   | Granola                                                                                       | 78,73      | 81,77                    | 3,03       | 6    |
| 10  | Claude                                                                                        | 100,03     | 105,73                   | 5,70       | 1    |

Em 10 de 10 rodadas o card some no **mesmo quadro** em que a casa é preenchida (medido).

Encerramento: 127,8 s a headline amarela some em corte seco (início da frase "Se quiser que eu mande a lista completa"); 130,33 s entra o bloco de CTA "[AI] / (ou clique no link da bio)" e fica até o fim (133,4 s). A grade completa permanece.

| Área                       | Estado               | Observação                                                                                                                                                                          |
| -------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Montagem                   | observado            | Câmera única. Jump cuts no mesmo enquadramento, apertando pausas (ex.: 1,07 s). Contagem exata não esclarecida: o detector se confunde com gestos; há da ordem de 20 saltos fortes. |
| Composição                 | observado            | Quatro faixas fixas: grade (topo), rosto (meio), card/legenda (peito), headline (abaixo).                                                                                           |
| Tipografia e legenda       | observado            | Ver seção 5. Sem destaque de palavra, sem animação.                                                                                                                                 |
| Movimento de câmera / zoom | **ausente** (medido) | Fundo rastreado em todos os quadros: deriva mediana 0,01 px/quadro, nenhuma mudança de escala. Tripé, sem punch-in.                                                                 |
| B-roll / inserts           | ausente              | Nenhum em 133 s. Os logos são o único material externo.                                                                                                                             |
| Transições                 | ausente              | Só corte seco.                                                                                                                                                                      |
| Cor / textura              | não esclarecido      | Imagem com cara de celular sem tratamento pesado; sem grão, vinheta ou filtro evidente.                                                                                             |
| Som                        | não esclarecido      | Ver seção 8.                                                                                                                                                                        |

## 4. Como o estilo escolhe o que fazer

| Regra  | Quando usar / evitar                                                                                                                        | Recurso        | Evidência        | Força                        |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ---------------- | ---------------------------- |
| REG-01 | A grade vazia e a headline já estão no quadro 0. Não há abertura nem vinheta.                                                               | REC-01, REC-05 | f0               | ocorrência única (1 vídeo)   |
| REG-02 | O card entra quando o **nome é dito**, não quando ele responde. Fica o tempo que ele levar pensando (0,4 a 5,7 s) — não tem duração fixa.   | REC-02         | 10/10 rodadas    | recorrente                   |
| REG-03 | Enquanto o card está na tela, **não há legenda**, mesmo se ele estiver falando (ex.: 14,2–17,5 s ele comenta e nada é legendado).           | REC-02, REC-04 | rodadas 3, 9, 10 | recorrente                   |
| REG-04 | O logo vai para a casa no instante da palavra-número, e a legenda desse instante é só o número ("Dez,", "Quatro,", "Três,").                | REC-03         | 10/10            | recorrente                   |
| REG-05 | A ordem é fora de sequência (10, 4, 7, 9, 8, 2, 3, 5, 6, 1) e o **1º lugar fica por último**, com a deliberação mais longa (5,7 s de card). | estrutura      | tabela acima     | hipótese de função: suspense |
| REG-06 | Legenda só da fala do apresentador; a voz de quem pergunta não é legendada — o card faz esse papel.                                         | REC-04         | todas            | recorrente                   |
| REG-07 | Nada de zoom, B-roll ou efeito para "dar ritmo". O ritmo vem da troca de rodadas e dos cortes de pausa.                                     | —              | medição de fundo | recorrente neste vídeo       |
| REG-08 | No CTA a headline sai para dar lugar ao bloco de chamada; a grade fica.                                                                     | REC-06         | 127,8–133,4 s    | ocorrência única             |

## 5. Composição e identidade (quadro 1080×1920)

| Elemento         | Observado (medido em px, salvo indicação)                                                                                                                                                                                                                                                                                                                                                                                                                | A preservar                                                      |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Grade de números | 10 selos amarelos ~73×73, cantos arredondados (~14, estimado), contorno preto (~4, estimado), número preto bold. Linha 1 (1–5) em y=224; linha 2 (6–10) em y=416. Colunas em x=158, 332, 504, 676, 834 (espaçamento ~172, última coluna um pouco mais próxima: feito à mão).                                                                                                                                                                             | 2 linhas × 5, no terço superior, sobre o fundo real (sem painel) |
| Logo na casa     | ~80×80, cantos arredondados, logo abaixo do número (vão ~14): linha 1 em y≈312, linha 2 em y≈505                                                                                                                                                                                                                                                                                                                                                         | logo fica **embaixo** do número, mesmo tamanho do selo           |
| Card do logo     | 218×218 (medido nas 10 ocorrências: 216 a 232), cantos ~40 (estimado), fundo do próprio ícone do app; centro ≈ (540, 1285)                                                                                                                                                                                                                                                                                                                               | mesmo lugar da legenda; ~2,7× o tamanho do logo na casa          |
| Legenda          | 1 linha, centro y≈1293, branca, sem caixa, sombra suave escura; minúsculas com maiúscula inicial e pontuação; 1 a 4 palavras; largura mediana 462, máxima 849. Sans bold de formas abertas — **fonte não identificada**. Melhor substituta medida: **Satoshi peso 800, ~67 px** (sobreposição de 0,77 com o vídeo; Segoe UI Bold 0,75; Gotham Bold 0,69). O vídeo é um pouco mais pesado e compacto que a Satoshi Bold. Ver `evid/fontes_comparacao.png` | pequena e discreta, logo acima da headline                       |
| Headline         | Caixa amarela 882×208 em (122, 1426), cantos ~12; texto preto bold, 2 linhas centralizadas ("Ranking das principais / ferramentas de IA"). Linha 1 com ~800 px de largura. Família Gotham/Montserrat, peso entre Bold e Black: **Gotham Black ~69 px** é a mais próxima das instaladas; Montserrat ExtraBold é candidata provável, não testada (não está instalada). A comparação automática da headline falhou na segmentação; conclusão é visual       | fixa o vídeo todo; é o título do post dentro do vídeo            |
| Amarelo          | RGB ≈ (254, 254, 4) amostrado (compressão pode alterar)                                                                                                                                                                                                                                                                                                                                                                                                  | mesma cor em selos, headline e CTA                               |
| CTA              | "[AI]" amarelo bold grande (~120 px, estimado) + "(ou clique no link da bio)" amarelo pequeno + legenda branca logo abaixo                                                                                                                                                                                                                                                                                                                               | palavra-chave entre colchetes como elemento maior                |

Ao trocar texto/fonte: recalcular a caixa da headline pelo texto real (2 linhas equilibradas) e manter legenda em 1 linha dentro de ~850 px.

## 6. Receitas

**REC-01 — Grade 1–10 fixa.** Estática do quadro 0 ao último. Sem entrada, sem saída. Casas vazias mostram só o número.

**REC-02 — Card do logo (pop).** t=0 = nome dito pela voz fora de quadro.

| Propriedade                                            | Valor                                                                                                                                                                                                                                                                           | Origem                                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Escala                                                 | 67% → 83% → 100% nos 3 primeiros quadros visíveis (146 → 182 → 218 px; passos iguais de ~36 px = linear, sem overshoot). Extrapolando, parte de ~50% no quadro anterior, invisível. Reproduzir: escala 0,5 → 1,0 linear em 4 quadros (0,13 s a 30 fps), visível a partir do 2º. | medido nas 10 ocorrências (`evid/pops_todos.png`); todas iguais, ±2 px |
| Opacidade                                              | cheia desde o 1º quadro                                                                                                                                                                                                                                                         | observado                                                              |
| Posição                                                | fixa, centro (540, 1285)                                                                                                                                                                                                                                                        | medido                                                                 |
| Blur / rastro                                          | ausente no trecho inspecionado                                                                                                                                                                                                                                                  | observado                                                              |
| Permanência                                            | parado; dura até a palavra-número (0,43–5,70 s)                                                                                                                                                                                                                                 | medido                                                                 |
| Saída                                                  | corte seco, 1 quadro                                                                                                                                                                                                                                                            | medido 10/10                                                           |
| Dependência: legenda desligada enquanto o card existe. |

**REC-03 — Logo cai na casa.** No quadro seguinte ao último do card, o logo já está na casa em tamanho final. **Não há voo** do card até a grade, nem pop na casa (ausente, inspecionado em `slot10.png`). Coincide com jump cut e com a volta da legenda.

**REC-04 — Legenda discreta.** Troca seca, sem animação, sem palavra colorida. Mediana 0,77 s por bloco (p10 0,46 · p90 1,23). Quebra por unidade de sentido curta. Corrige a fala para o texto limpo (nomes certos, sem muletas).

**REC-05 — Headline fixa.** Estática de 0 a 127,8 s; sai em corte seco.

**REC-06 — Bloco de CTA.** Entra em corte seco em 130,33 s junto da palavra "escreve"; fica parado; a legenda branca continua trocando na linha de baixo.

Conferência de todas: pendente (nada foi reproduzido ainda).

## 7. B-roll e apoio

Não há B-roll. Material de apoio = 10 ícones de app (quadrados arredondados, como na loja de apps). Para conteúdo novo: usar o ícone/logo oficial de cada item, todos no mesmo formato quadrado; registrar a origem de cada um.

## 8. Montagem, câmera e som

- **Montagem:** plano único de tripé; pausas apertadas com jump cut no mesmo enquadramento. Pausas ≥0,25 s que sobraram: 14 no vídeo todo, a maioria logo antes/depois de um número (respiro de suspense preservado).
- **Câmera:** parada (medido). Nenhum zoom de edição.
- **Som:** mistura completa em −14,2 LUFS, pico −0,5 dBTP (medido). Nas pausas o volume cai para −35 a −47 dB, o que sugere **sem trilha contínua** (estimado, não ouvido). Efeito sonoro no pop do card ou na queda na casa: **não esclarecido** — precisa de escuta. Duas vozes: apresentador (legendado) e quem pergunta, fora de quadro (não legendado).

## 9. Aplicação ao bruto (procedimento previsto)

1. Gravar/receber o bruto no formato pergunta-e-nota (alguém dita os itens, a pessoa dá a nota), câmera parada, espaço livre no alto para a grade e no peito para card + legenda.
2. Transcrever; marcar por item: tempo do nome dito (entra card) e tempo da palavra-número (sai card, preenche casa).
3. Cortar pausas com jump cut, preservando o respiro antes do número.
4. Montar as 4 camadas (HyperFrames atende bem: tudo é posicionamento estático + 1 pop). Trocar headline, itens, logos e CTA pelo conteúdo novo.
5. Teste curto de 1 rodada antes de montar as 10.

## 10. Pendências

- Ouvir o áudio para confirmar trilha/SFX.
- Fonte exata da legenda e da headline (testar Montserrat ExtraBold quando disponível).
- Contagem exata de jump cuts.
- Estilo visto em 1 vídeo só: outra referência do mesmo autor ajudaria a separar regra de acaso.
