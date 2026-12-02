# Identidade

## Padrão vigente (variante aprovada)

| Item                             | Valor                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------ |
| Fonte do título e dos botões     | "Classic" dos Stories do Instagram: San Francisco Bold (arquivo `SF-Pro-Display-Bold.otf`) |
| Título                           | Caixa amarela `#FFD60A`, letra preta `#111`, em maiúsculas, 72 px                          |
| Botão da resposta boa (esquerda) | Verde `#1FAA4B`, letra branca, inicial maiúscula, 72 px                                    |
| Botão da resposta ruim (direita) | Vermelho `#F0222C`, letra branca                                                           |
| Caixas                           | Justas ao texto, cantos de 13 px (jeito do texto com fundo do Instagram)                   |
| Etiquetas das ilustrações        | Verdana Bold, maiúsculas, 17–22 px, branca sobre pílula colorida                           |
| Contorno das ilustrações         | Escuro `#1F2937` de 3,5 px + borda branca por fora                                         |
| Cartão final                     | Roboto (já vem no HyperFrames), fundo branco                                               |

As cores ficam nas variáveis `--amarelo`, `--verde` e `--vermelho` no começo do `index.html`.

## Identidade da referência original (para quando pedirem "igual à referência")

| Item   | Valor                                                                                                        |
| ------ | ------------------------------------------------------------------------------------------------------------ |
| Fonte  | Serifada gorda; a mais próxima encontrada foi a Caprasimo (Google Fonts, gratuita). Provável, não confirmada |
| Título | Caixa vermelha `#FD1A25` de 856×152 px, letra branca                                                         |
| Botões | Azul `#156BD7` (esquerda) e laranja `#FC9B09` (direita), 376×204 px, letra branca                            |
| Cantos | ~22 px (estimado)                                                                                            |
| Som    | Sem efeitos e sem trilha                                                                                     |

## Fontes: o que vai e o que não vai no pacote

A San Francisco e a Verdana são fontes de sistema com licença própria e **não** estão no pacote. O `scripts/novo_projeto.py` procura as duas no computador e copia para `assets/fonts` do projeto. Se não achar:

- San Francisco Bold: no Mac ela já existe; no Windows, instale a SF Pro (site de fontes da Apple) ou troque no `index.html` por `Inter` com peso 700, que já vem no HyperFrames e é a mais parecida. Avise a pessoa da troca.
- Verdana Bold: troque por `Open Sans` 700 ou `Inter` 700.

Ao trocar por uma fonte que já vem no HyperFrames, apague o `@font-face` correspondente e use o nome da família direto.

## O que a pessoa pode trocar

- Pergunta do título e nome das duas respostas.
- Cores (título e botões).
- Fonte, mantendo peso bem marcado e leitura rápida.
- Objeto central das ilustrações, conforme o assunto.
- Conteúdo do cartão final.

## Ao trocar texto ou fonte

- O título precisa caber em uma linha dentro de 856 px. Se não couber, reduza a letra (até ~60 px) antes de quebrar a frase.
- Os botões ficam centrados em x 280 e x 800: confira que as duas caixas não se encostam (sobra mínima de ~60 px entre elas) e não saem da tela.
- Com nomes de tamanhos muito diferentes, mantenha a mesma letra nos dois; as caixas ficam de larguras diferentes, o que é normal nesse estilo.
- Não use logos, rostos ou prints de terceiros como identidade do cliente.
