# Histórico das orientações

De onde veio cada regra. **Este arquivo não acrescenta regras:** as vigentes estão em `regras-vigentes.md`. Itens "substituído" não devem ser executados.

Projeto de origem: Reel "formatos virais", bruto de 4min49s, aplicado em 19/11/2026. Todas as orientações vieram da mesma pessoa, pela conversa ou por comentários no app de revisão.

| #   | Versão | Onde           | Pedido (resumo fiel)                                                                                                                     | O que foi feito                                                            | Estado                              |
| --- | ------ | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------- |
| 1   | estudo | fonte          | Usar Inter                                                                                                                               | Legenda em Inter SemiBold                                                  | vigente                             |
| 2   | estudo | ferramenta     | Usar o HyperFrames e colocar no revisor para revisar                                                                                     | Projeto HyperFrames, registrado no app de revisão antes de qualquer render | vigente                             |
| 3   | v1     | vídeo todo     | Muitos erros de corte, várias repetições dela                                                                                            | Transcrição do corte + conferência de vãos; quatro recomeços removidos     | vigente                             |
| 4   | v1     | painel de cima | Só os vídeos dela não ficou bom; pegar vídeos da internet (TikTok, Shorts, Instagram) conforme o tema de cada fala                       | Busca de exemplos por frase, com prévia                                    | vigente; aplicado em 1 de 5 trechos |
| 5   | v1     | painel de cima | Desfocar os textos em alguns momentos para não confundir com a legenda do vídeo                                                          | Desfoque gradual no terço de baixo do painel de cima                       | vigente                             |
| 6   | v1     | som            | Colocar música e efeitos sonoros de acordo com o que ela fala                                                                            | Música + 14 efeitos presos a palavras                                      | vigente                             |
| 7   | v1     | grade          | Na parte dos formatos mais virais pode colocar os dela, sem a nomenclatura, porque o nome que está ali não é o correto                   | Grade 3x2 sem rótulos                                                      | vigente                             |
| 8   | v1     | música         | Música mais pop, porque o público dela é bem feminino                                                                                    | "Paris" (The Chainsmokers)                                                 | **substituído pelo item 14**        |
| 9   | v2     | 32 s           | Aqui tem uma tela preta                                                                                                                  | O vídeo de exemplo tinha quadros pretos; trecho trocado                    | vigente (regra: conferir preto)     |
| 10  | v2     | 41,5 s         | Colocar uma representação dos vídeos de caixinha de pergunta e conteúdo chato; o vídeo colocado era do marido dela e não casa com o tema | Caixinha: Reel da internet. Conteúdo chato: bruto dela parado              | vigente                             |
| 11  | v2     | 53,8 s         | Na hora que ela fala "demorou demais", colocar em tela cheia                                                                             | Tela cheia com zoom e whoosh                                               | vigente                             |
| 12  | v2     | caixinha       | Borra o rosto da pessoa                                                                                                                  | Borrão no rosto do terceiro                                                | vigente                             |
| 13  | v3     | CTA            | No CTA do final, colocar ela em tela cheia também                                                                                        | Tela cheia de 74,3 s ao fim                                                | vigente                             |
| 14  | v3     | música         | Trocar a música, porque com voz ficou estranha                                                                                           | Instrumental ("Monkeys Spinning Monkeys", Kevin MacLeod)                   | vigente                             |
| 15  | v4     | CTA            | Desce a legenda                                                                                                                          | Legenda em y 1240 na tela cheia do CTA                                     | vigente                             |
| 16  | v5     | vídeo todo     | Aprovado, pode renderizar                                                                                                                | Render final                                                               | concluído                           |

## Escolhas de quem montou (não pedidas, não contestadas)

- Legenda toda em minúsculas e sem pontuação.
- "Conteúdo chato" ilustrado com material da própria cliente, para não expor um terceiro como exemplo negativo.
- Pausa mantida depois de "tirar um print", por ser a piada.
- Zoom da tela cheia limitado a +12 % em trechos longos.

## Erros de execução que viraram cuidado

- Desfoque com máscara em tons de cinza deixou os vídeos em preto e branco: a máscara precisa estar em yuv420p com os três planos preenchidos.
- Trecho baixado em webm com corte saiu vazio: reconverter com os tempos zerados.
- Uma variável com o mesmo nome para o corpo da fonte e o desenho da seta quebrou a legenda: corrigido no script da skill.
