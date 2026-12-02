# Histórico das orientações

Este arquivo explica de onde veio cada decisão. **Não contém regras extras**: o que vale está em
`regras-vigentes.md`. Itens marcados como substituídos não devem ser executados.

## Origem

- **Referência:** Reel de @rony (Rony Meisler), "Ranking das principais ferramentas de IA",
  instagram.com/reel/DYIeg-Xpdw1, publicado em 09/05/2026, 133,4 s. Estudo em `relatorio.md`.
- **Aplicação:** bruto de 263,8 s (2160×3840, 30 fps) de um ranking de 5 formatos de vídeo, com uma voz fora de
  quadro ditando os itens. Vídeo final de 59,8 s aprovado e renderizado em 19/11/2026.

## Orientações de quem encomendou, em ordem

| #   | Orientação (resumo fiel)                                                                                                                                                                                                 | Estado                       | Virou         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- | ------------- |
| 1   | Usar HyperFrames e colocar no revisor para revisar                                                                                                                                                                       | vigente                      | regra 31      |
| 2   | Pode pegar vídeos de outros criadores na internet, conforme os formatos, se não achar na pasta o vídeo de que ela fala; usar os vídeos dela nos bons e os de outros nos ruins; desfocar o rosto para não ficar explícito | vigente                      | regras 9 e 11 |
| 3   | Usar imagens principalmente do Instagram e do TikTok, de acordo com os temas; não usar banco de imagem; têm de ser imagens reais, senão fica genérico                                                                    | vigente                      | regra 10      |
| 4   | Precisa ter uma música de fundo também                                                                                                                                                                                   | vigente                      | regra 27      |
| 5   | "Essa música não ficou boa" (era uma faixa cômica, Sneaky Snitch, de Kevin MacLeod)                                                                                                                                      | vigente                      | regra 29      |
| 6   | Comentário em 38,4 s: "aqui ela erra e repete"                                                                                                                                                                           | vigente                      | regra 24      |
| 7   | Comentário em 48,8 s: "nessa parte final, o ranking pode sumir de cima também"                                                                                                                                           | vigente                      | regra 21      |
| 8   | Comentário em 47,0 s: "aqui ela fica um tempo em silêncio, melhorar esse corte"                                                                                                                                          | vigente, com ressalva abaixo | regra 25      |
| 9   | Comentário em 47,7 s: "aqui na fala dele tem que ter legenda"                                                                                                                                                            | vigente                      | regra 15      |
| 10  | "Pode renderizar" depois da versão 4                                                                                                                                                                                     | aprovação do vídeo           | regra 32      |

## Retorno da cliente em 26/11/2026

Veio depois de a skill ser aplicada a outro vídeo ("Ferramentas para editar vídeo rápido"), por mensagem.

| #   | Orientação (resumo fiel)                                                                                                                 | Estado  | Virou                                 |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------- |
| 11  | Os números e a headline precisam ficar na zona segura do Instagram, para não ficarem atrás dos ícones de like, comentários, legenda etc. | vigente | regras 33 e 34                        |
| 12  | Os cortes precisam tirar todo silêncio e deixar dinâmico; ainda está deixando silêncio, com nem quem pergunta nem quem responde falando  | vigente | regras 23b a 23e e 25                 |
| 13  | A tarja amarela está vazando; tem de ficar do mesmo tamanho do escrito                                                                   | vigente | regra 20b                             |
| 14  | Os cortes devem seguir as diretrizes já dadas para as outras skills do pacote (fala sem respiros, L-cut, não comer palavras)             | vigente | regras 23b a 23e; `scripts/cortar.py` |

| 15 | Usar a fonte Classic do Instagram (San Francisco Bold) nos letterings | vigente | regra 35 |

Sobre o item 13: no primeiro vídeo a tarja parecia certa porque a caixa fixa tinha sido desenhada para aquela
headline. Com um texto mais curto, a mesma caixa sobrou dos lados.

## Pedido da V2 (26/11/2026)

| #   | Orientação (resumo fiel)                                                                                                                                                | Estado        | Virou           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | --------------- |
| 16  | Fazer uma V2 da skill com os números brancos em vez de amarelos                                                                                                         | vigente na V2 | regra 36        |
| 17  | No lettering de baixo, letra branca com um traçado preto apenas, sem o shape atrás (veio com uma imagem de exemplo: palavra branca em negrito com contorno escuro fino) | vigente na V2 | regras 20 e 20b |

A skill ranking (amarela, com tarja) continua existindo sem mudança. Na V2, as orientações 13 (tarja justa ao
texto) e as menções a amarelo deixam de se aplicar, porque não há tarja.

## Substituído

- **Cards com vídeo de banco gratuito e de canais do YouTube** (primeira versão dos cards dos itens criticados):
  substituído pela orientação 3. Não usar.
- **Vídeo sem trilha**, como parecia ser a referência: substituído pela orientação 4.
- **Trilha cômica** (Sneaky Snitch): recusada pela orientação 5. Trocada por "Death of a Bluebird", de
  Rorschach Roy, que foi para o vídeo aprovado sem comentário.
- **Grade visível até o último quadro**, como na referência: substituído pela orientação 7.
- **Pergunta final sem legenda**, por analogia com os nomes dos itens: substituído pela orientação 9.
- **Gotham Black nos títulos e Satoshi 800 na legenda**, substitutas escolhidas no estudo da referência:
  substituídas pela orientação 15.
- **Caixa da headline de tamanho fixo** (882×208): substituída pela orientação 13.
- **Grade com selos em y=150 e headline em y=1426–1634**, posições do vídeo aprovado: fora da zona segura;
  substituídas pela orientação 11.
- **Montagem por trechos marcados à mão** (`montar.py`) **e "preservar um respiro antes da posição"**:
  substituídos pelas orientações 12 e 14. O script antigo saiu do pacote.

## Ressalvas

- **Orientação 8:** no áudio havia só 0,13 s de silêncio naquele ponto. O que se vê é a apresentadora calada
  por cerca de 2,5 s enquanto a voz fora de quadro faz a pergunta. O corte foi apertado e a pergunta ganhou
  legenda. Foram oferecidas duas alternativas (cortar a pergunta, ou cobrir o trecho com a grade em tela cheia)
  e a pessoa aprovou o vídeo sem escolher nenhuma. Em um caso parecido, aperte o corte e pergunte.
- **Escolhas não comentadas:** grade de uma linha com 5 casas, miniatura de 124 px, legenda que sobe quando há
  fala com o card na tela, headline escrita pelo editor, volume da trilha e ausência de efeito sonoro foram
  para o vídeo aprovado sem objeção, mas ninguém as pediu nem elogiou. Estão marcadas como ESCOLHA nas regras.
- **Frase mantida:** "…em segundo lugar, mas eu botaria em sexto" ficou inteira no vídeo, apesar de o ranking
  ter 5 posições.
