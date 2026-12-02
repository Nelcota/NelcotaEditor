# Validação

## O que foi executado

Um vídeo, do começo ao fim: ranking de 5 formatos de vídeo, 59,8 s, 1080×1920, 30 fps, em HyperFrames 0.9.70
no Windows. Quatro versões passaram pelo revisor; a quarta foi aprovada com "pode renderizar" e renderizada
(H.264, 92 MB, −15,3 LUFS, pico −1,2 dB).

| Item                               | Conferência                                                 | Resultado                                                      |
| ---------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------- |
| `scripts/gerar.py` (layout antigo) | rodado em 25/11/2026 com o `projeto.json` do vídeo aprovado | `index.html` idêntico, byte a byte, ao da versão aprovada      |
| `npx hyperframes check`            | em todas as versões                                         | 0 erros                                                        |
| Pop do card                        | quadros em 0,07 / 0,10 / 0,14 s                             | card cresce em 3 quadros, sem fade                             |
| Card → casa                        | quadros logo depois de cada palavra-número                  | card some e miniatura aparece no mesmo instante, nas 5 rodadas |
| Legenda que sobe                   | quadro em 25 s                                              | legenda acima do card, sem colisão                             |
| Chamada final                      | quadros em 48,5 e 58,5 s                                    | grade e headline somem; "[EU QUERO]" entra                     |
| Render final                       | folha de 7 quadros ao longo do arquivo, duração e volume    | camadas no lugar                                               |

## Mudanças de 26/11/2026 (depois do retorno da cliente)

Estas mudanças foram testadas no material do primeiro vídeo, **não** no vídeo em que a cliente apontou os
problemas, e ainda não passaram por aprovação.

| Item                           | Conferência                                                                         | Resultado                                                                                                                                                               |
| ------------------------------ | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Zona segura                    | `gerar.py` novo no projeto de 5 casas; 6 quadros com os limites desenhados por cima | grade, card, legenda, tarja e chamada final dentro dos limites; `hyperframes check` sem erros                                                                           |
| Tarja justa                    | mesmo teste; headline de 2 linhas                                                   | fonte ajustada para 52 px, tarja de y=1324 a 1500 abraçando o texto                                                                                                     |
| `scripts/cortar.py`            | rodado no bruto do primeiro vídeo com 10 trechos marcados com sobra                 | 14 pedaços, 4,37 s de silêncio tirados; nenhum silêncio acima de 0,25 s na saída (maior: 0,24 s); o relatório apontou com "ATENÇÃO" os 3 trechos marcados curtos demais |
| Fonte Classic                  | `gerar.py` num projeto sem a pasta de fontes; 5 quadros                             | o script copiou `SF-Pro-Display-Bold.otf` do computador; headline em 56 px, legenda em 64 px, tudo dentro da zona segura                                                |
| `scripts/conferir_palavras.py` | copiado sem alteração da skill contraste                                            | não rodado nesta skill                                                                                                                                                  |

## V2 (26/11/2026)

A V2 foi conferida só em quadros, no material do primeiro vídeo. Nenhum vídeo foi renderizado nem aprovado
nesta identidade.

| Item                           | Conferência                     | Resultado                                                                                                   |
| ------------------------------ | ------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Selos brancos                  | 5 quadros do projeto de 5 casas | selos brancos com contorno e número pretos                                                                  |
| Headline e chamada com traçado | mesmos quadros                  | letra branca, traçado preto por fora, sem forma atrás; dentro da zona segura; `hyperframes check` sem erros |

Não conferido: leitura do lettering branco sobre roupa ou fundo claros (o teste tinha camiseta preta).

## O que não foi conferido

- **Áudio.** Ninguém ouviu durante a edição: cortes, nome dos itens, volume e escolha da música vieram de
  transcrição e medição. A aprovação de quem encomendou é a única escuta registrada.
- **Movimento contra a referência.** Os valores do pop foram medidos na referência e implementados; não houve
  comparação lado a lado, quadro a quadro, entre o render e a referência.
- **Grade de 6 a 10 casas.** O gerador produz as duas linhas com as medidas da referência, mas isso nunca foi
  renderizado nem visto num vídeo. Confira os quadros com atenção na primeira vez.
- **Outro enquadramento, outra identidade, outra fonte.** Só um bruto e uma identidade foram testados.
- **Fontes da referência.** Não identificadas. A skill usa a Classic do Instagram por pedido da cliente.
- **Queda para Inter 700** quando a fonte não existe no computador: o aviso foi escrito, mas esse caminho não
  foi renderizado.
- **Efeito sonoro na referência.** Não esclarecido.

## Limites conhecidos

- O estilo foi estudado em uma única referência; as regras marcadas REF são hipóteses daquele vídeo.
- Baixar vídeos do TikTok falhou no ambiente usado; as imagens dos cards de terceiros foram capas dos vídeos.
  Não houve busca no Instagram.
- O transcritor junta frases reiniciadas e erra nomes próprios e termos em inglês.
