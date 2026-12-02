# Histórico das orientações

Para entender de onde as regras vieram. **Nada aqui é regra ativa**; o que vale está em `regras-vigentes.md`. Datas de novembro de 2026.

## Pedido inicial

Estudar um Reel de talking head (46,6 s, 1080×1920, 30 fps). Observação da pessoa: "cortes bem dinâmicos, quase não deixa nenhuma pausa na fala + legenda aparecendo na tela".

## Decisões e correções, na ordem

| #   | Fala da pessoa                                                                                                                                                                                                         | Efeito                                                                                          | Estado                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------- |
| 1   | Perguntou se a análise de fontes, entradas e inserts estava completa                                                                                                                                                   | Segunda passada na referência: 17 blocos medidos palavra a palavra, fontes e layout             | incorporado ao relatório        |
| 2   | "Misto, como no vídeo" (como os blocos entram)                                                                                                                                                                         | Blocos animados e secos misturados, ≈6 para 4                                                   | **vigente**                     |
| 3   | "tem muitas pausas muito grandes, precisa deixar isso mais dinâmico" (v001)                                                                                                                                            | Corte por detecção de fala em vez de volume; folgas de 0,05/0,08 s                              | substituído pelo item 7         |
| 4   | "pontuação, vírgula, essas coisas, não está sendo respeitado" (v001)                                                                                                                                                   | Texto com pontuação e caixa de frase; quebras na pontuação                                      | **vigente**                     |
| 5   | "alguns textos têm animações que vêm de baixo, vêm do lado, palavra por palavra" (v002)                                                                                                                                | Deslocamento medido na referência e aplicado                                                    | **vigente**, na forma do item 6 |
| 6   | "a palavra abrindo da esquerda para direita não é isso que eu quero… movimento de desfoque e movimento suave… de acordo com a melhor diagramação" (v002)                                                               | Toda entrada animada virou deslize com desfoque; direção pela posição do bloco                  | **vigente**                     |
| 7   | "os cortes podem ficar mais próximos… aplicando um L-cut ou J-cut" (v003)                                                                                                                                              | Imagem rente à fala (0,02/0,03 s) e som sobreposto na emenda                                    | **vigente**                     |
| 8   | "as entradas têm que ser palavra por palavra; tem algumas vezes entrando linha ainda" (v003)                                                                                                                           | Nenhum grupo de palavras entra junto, inclusive na legenda corrida                              | **vigente**                     |
| 9   | "está aprovado, tem que pôr uma música viral do nosso banco de músicas" (v004)                                                                                                                                         | Imagem e texto aprovados; trilha adicionada                                                     | **vigente**                     |
| 10  | "tem que ser uma música mais instrumental, sem voz" (v005)                                                                                                                                                             | Trilha trocada por instrumental                                                                 | **vigente**                     |
| 11  | "Ficou bom" (v006)                                                                                                                                                                                                     | Trilha e volume aprovados                                                                       | fechado                         |
| 12  | "quero que tenha uma orientação para usar algumas músicas de acordo com o tema… análise do tema… uma mais motivacional, uma mais divertida, outra mais de suspense… selecione e adicione na skill" (depois da entrega) | Guia de música por tema, oito faixas instrumentais do banco dentro da skill e script que aplica | **vigente**                     |

## Rejeitado — não usar

- **Palavra revelada da esquerda para a direita por recorte** (v002): leitura do quadro "criatura" da referência. A pessoa rejeitou.
- **Corte só pelo volume do áudio, com folgas largas** (v001): deixou 17 pausas acima de 0,2 s, até 1,05 s.
- **Grupos de 2–3 palavras entrando juntos** (v001–v003), em bloco ou em legenda corrida.
- **Texto sem pontuação e todo em minúsculas** (v001).
- **Música com letra** (v005, "Money so big – Yeat").

## Diferenças conscientes em relação à referência

- Na referência, a legenda corrida entra com o trecho inteiro de 1–3 palavras; aqui entra palavra por palavra, por decisão da pessoa (item 8).
- A referência tem negritos que parecem surgir letra a letra; a pessoa pediu deslize com desfoque no lugar (item 6).
- A referência não tem sombra no texto nem chamada para ação.
- Não foi possível confirmar por escuta se a referência tem música; a trilha é decisão da pessoa.

## Erros de análise corrigidos no caminho

- Primeira passada contou 14 blocos (eram 17), estimou a fonte em 60–66 px (era ≈78 px) e disse que todos os blocos tinham fade (10 têm, 7 são secos).
- A entrada tinha sido registrada só como "fade"; o deslocamento existe e foi medido depois da correção da pessoa.
