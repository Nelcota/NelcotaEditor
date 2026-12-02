# Histórico de decisões

Serve para entender por que as regras são como são. **Nada aqui é regra ativa**: as regras estão em `regras-vigentes.md`.

## Origem

- Referência estudada: um Reel de uma advogada, publicado em 05/11/2026, 45,4 s, 1080×1920, 30 fps, com a pergunta "De quem é a casa?" e os botões "Dono" e "Morador", 7 casos. Estudo completo em `relatorio.md`.
- Primeira aplicação: vídeo "Viraliza ou vende", bruto de 3min38 com repetições, reduzido a 53 s com 4 casos e uma chamada final.

## Linha do tempo das orientações

| Versão | Pedido                                                                            | O que mudou                                                                                                                                       | Estado                                      |
| ------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| v1     | Aplicar o estilo com HyperFrames                                                  | Tarja, botões, 4 ilustrações, voo, pulso, plano fechado e cartão. Ilustrações desenhadas em vetor. Resposta dupla com ilustração dividida em duas | Base vigente                                |
| v2     | Comentário em 46 s: cartão final "muito grande", "mais cara de Instagram"         | Cartão refeito como folha de comentários do Instagram, de 800×538 para 700×318 px                                                                 | Vigente                                     |
| v3     | "Coloca uns efeitos sonoros"                                                      | 14 efeitos por evento (REC-09). A referência não tinha som                                                                                        | Vigente (variante)                          |
| v4     | Trocar os lados dos botões                                                        | Resposta boa (Vende) à esquerda, a outra à direita; voos e pulsos acompanham                                                                      | Vigente                                     |
| —      | Aprovado e renderizado                                                            | Primeiro arquivo final                                                                                                                            | Substituído pelo final v2                   |
| v5     | Cliente: "fonte nativa do Insta", título amarelo, bom em verde e ruim em vermelho | Fonte Instagram Sans Bold; cores novas                                                                                                            | Cores vigentes; **fonte substituída na v6** |
| v6     | "Poderia usar essa Classic"                                                       | Fonte Classic (San Francisco Bold)                                                                                                                | Vigente                                     |
| v7     | Caixas "mais parecidas com o Instagram", menores, cantos mais arredondados        | Caixas justas ao texto com cantos de 30 px, feito antes de receber o print                                                                        | **Cantos substituídos na v8**               |
| v8     | Print "Classic font"                                                              | Caixas justas ao texto, cantos de 13 px                                                                                                           | Vigente                                     |
| —      | Aprovado e renderizado                                                            | Arquivo final v2                                                                                                                                  | Exemplo aprovado                            |

## Depois da primeira aplicação (uso em outros vídeos)

| Data       | Pedido                                                                                                                                                                                            | O que mudou                                                                                                                                                                                  | Estado                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 25/11/2026 | O nome certo do estilo é "Contraste"                                                                                                                                                              | Skill renomeada de `isso-ou-aquilo` para `contraste`; "isso ou aquilo" continua como apelido que aciona a skill                                                                              | Vigente                                                          |
| 25/11/2026 | "Tira os respiros da fala"                                                                                                                                                                        | REG-06b: silêncios acima de 0,25 s cortados dentro dos casos; `cortar.py` faz isso por padrão. Substitui a regra antiga "não corte respiros dentro de um caso"                               | Vigente                                                          |
| 25/11/2026 | "Põe no 1.1x", depois: "a aceleração não precisa, deixa em aberto para quem usar a skill"                                                                                                         | Acelerar ficou **opcional** (`--velocidade`), padrão sem acelerar                                                                                                                            | Vigente                                                          |
| 25/11/2026 | "Na hora que eu falar CapCut aparecer a logo do CapCut"                                                                                                                                           | REG-11 e REC-02b: marca citada aparece com o logo verdadeiro no momento da palavra                                                                                                           | Vigente                                                          |
| 25/11/2026 | "As imagens que vão para um lado ou outro precisam ter contexto com a fala. Se for algum app aparece a logo real, se não for, cria a imagem que represente da melhor forma o que está sendo dito" | REG-10 e REG-11                                                                                                                                                                              | Vigente                                                          |
| 25/11/2026 | "Os cortes de um take pro outro quero mais dinâmico, finalizando uma fala já começa outra quase que embolando, sem respiro"                                                                       | REG-06c: pontas dos takes encostadas na voz e emenda em L-cut com 0,1 s de áudio sobreposto (`--pontas`, `--sobrepor`). O corte final para o plano fechado não espera mais os botões sumirem | Vigente                                                          |
| 25/11/2026 | "O takes quase embolando seria um L-cut, acredito", depois "ou é J-cut? talvez eu tenha confundido"                                                                                               | L-cut ficou como padrão e J-cut como opção (`--emenda j`). Com 0,1 s de sobreposição a diferença é de 3 quadros na posição do corte da imagem                                                | Vigente; escolha entre L e J ainda não confirmada por quem pediu |
| 25/11/2026 | "Entre minha fala e a do Gui precisa ter zoom out zoom in pra ficar mais dinâmico"                                                                                                                | REG-12 e REC-07b: enquadramento alterna aberto/fechado a cada troca de quem fala. Substitui "câmera parada" para vídeos com duas vozes                                                       | Vigente                                                          |

Esses pedidos vieram do uso da skill em outros vídeos (de outro apresentador), por mensagem. Os vídeos em si não passaram pela conversa que atualizou a skill.

| 25/11/2026 | Vendo o teste dos cortes: "em 23 segundos, quando ela fala 'desse', ficou cortado. Precisa estar bem especificado na skill para não comer as palavras, mesmo juntando bastante os takes" | Causa: o fim baixo da palavra foi tratado como silêncio (limite fixo de −32 dB), sobrou só 0,04 s depois dela e a fala seguinte entrou por cima. Correção: silêncio medido contra o ruído de fundo do trecho, folga de 0,12 s depois de cada fala, sobreposição só dentro do silêncio, relatório de emendas, `conferir_palavras.py` e a seção "Não comer palavras" nas regras | Substituída pela linha seguinte |
| 25/11/2026 | Ouvindo o teste corrigido: "pra mim ainda está parecendo cortada a palavra desse" | A primeira correção ainda cortava: o som da palavra só morre 0,23 s depois de a voz baixar, e o trecho tinha sido marcado curto. Correção: o script segue a cauda da palavra até o ruído de fundo (`--cauda`), a sobreposição só começa depois da cauda, o relatório avisa quando o trecho marcado acaba antes de o som morrer, e a regra passou a pedir trechos marcados com ~0,4 s de sobra. Registrado também que a transcrição não detecta fim de palavra comido | Vigente; confirmada na linha "agora ficou bom" |

| 25/11/2026 | Ouvindo o terceiro teste: "agora ficou bom" | Correção da cauda da palavra confirmada de ouvido por quem pediu | Vigente e confirmada |
| 25/11/2026 | "Adicionar na skill a questão de usar imagens reais: se for coisas que têm logo, empresas, não fazer animações [desenhos] como a gente tinha feito antes; só quando for coisas meio genéricas" | REG-11 reescrita como regra de decisão (imagem real para o que tem marca, desenho só para o genérico), com tabela nas regras e receita REC-02b ampliada para logo, ícone e print | Vigente |

## Leituras que foram interpretação de quem editou

- "Bom" = Vende e "ruim" = Viraliza, a partir da mensagem do cliente. Não houve correção depois.
- "Título em amarelo" = caixa amarela com letra preta. Não houve correção depois.
- A ordem do título ("Viraliza ou vende?") segue a fala, mesmo com os botões em ordem inversa.
- "Coisas que têm logo" foi estendido a telas e recursos de aplicativo (por exemplo a caixinha de perguntas): print ou ícone real em vez de desenho. Quem pediu falou de logos e empresas; a extensão é leitura de quem escreveu a skill.
- "Zoom out zoom in" foi lido como troca de enquadramento em corte seco (um plano por pessoa), não como zoom animado. Ainda não foi visto por quem pediu.

## Rejeitado ou abandonado

- Fonte Caprasimo e cores vermelho/azul/laranja da referência: trocadas a pedido do cliente (continuam descritas em `identidade.md` como identidade da referência).
- Faixa azul "Biblioteca de formatos no seu direct" dentro do cartão: saiu na v2.
- Retângulos grandes de tamanho fixo atrás dos textos: saíram na v7.
- "Não corte respiros dentro de um caso": substituída pela REG-06b.
- Acelerar a 1,1x como padrão: virou opção.
- "Câmera parada" e "sem zoom" em vídeo com duas vozes: substituídas pela REG-12.
- Desenhar em adesivo coisas que têm marca ou cara oficial (como no exemplo "Viraliza ou vende"): substituído pela imagem real (REG-11).
- Pontas com 0,04 s e sobreposição fixa de 0,1 s por cima da fala (primeira versão do L-cut): comeu o fim de "desse"; substituída.
- "Deixe ~0,5 s de respiro após a última fala para os botões sumirem": substituída pela REG-06c.
