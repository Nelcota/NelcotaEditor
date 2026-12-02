# Validação

## O que foi executado e aprovado

- **Vídeo:** "dinâmico", roteiro de venda, talking head de câmera frontal. Bruto 324,3 s → final 77,43 s, 2.323 quadros, 1080×1920, 30 fps, −15,6 LUFS.
- **Versão aprovada:** v6 ("pode renderizar", 19/11/2026); v7 e v8 (21/11/2026) completaram as palavras transparentes a pedido e foram renderizadas de novo. Não houve retorno depois da v8.
- **Aprovação humana:** o dono do estilo assistiu às versões no app de revisão e pediu as correções do `historico.md`.
- **Conferência técnica (sem ouvir):** `hyperframes check` sem erros; quadros estáticos inspecionados em cada versão (cerca de 50 na v1, depois os pontos alterados); pares de quadros em volta de quatro emendas na v6; contagem de quadros do corte e do arquivo final; espectrograma da voz num ponto.
- **Não conferido:** nada foi ouvido por quem montou. Movimento foi julgado por quadros, não por reprodução.

## Teste do pacote (25/11/2026)

Numa pasta limpa: `cortar.py` com 3 trechos (um `"pb"`) → 399 quadros esperados e obtidos, fala inteira na transcrição; `plano_exemplo.py` + `mix.py` + `recorte.py` sobre o corte aprovado → `check` sem erros e quadros iguais aos do vídeo final. `transcrever.py` rodou na GPU. O caminho de CPU da transcrição, o corte sem placa NVIDIA (libx264) e o recorte sem GPU **não foram executados**.

O ajuste automático de início e fim do `cortar.py` é mais novo que o corte aprovado (que foi afinado à mão ao longo das versões): confira sempre a transcrição do corte e a contagem de quadros.

## Versão 9 (26/11/2026)

Som reduzido aos destaques e corte em L-cut aplicados ao mesmo vídeo: 2.320 quadros esperados e obtidos, transcrição com as mesmas palavras da v8, `check` sem erros, pares de quadros em volta de oito emendas com imagem e gráficos trocando juntos. **Ainda não ouvida nem aprovada** por ninguém. O `cortar.py` do pacote passou a ser o de L-cut (testado com 3 trechos, um `"pb"`: 387 quadros, OK); o `plano_exemplo.py` continua com os tempos da v8, que diferem da v9 em até 0,2 s.

## Lista de conferência por vídeo

| Eixo       | Pergunta                                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------------------------- |
| Fala       | A transcrição do corte tem todas as palavras escolhidas? Algum corte de conteúdo foi avisado?                     |
| Emendas    | `cortar.py` deu `OK`? Imagem e gráficos trocam no mesmo quadro (dois quadros em volta de cada emenda)?            |
| Topo       | Nenhum lettering acima de 168 px? Algum texto do topo mais de 55% coberto pela cabeça?                            |
| Closes     | A fala inteira aparece, numa linha só, sem encostar na borda?                                                     |
| Manuscrita | Toda digitação termina com folga antes de sair (sem `AVISO` no plano)?                                            |
| Inserts    | Entram no gesto? São exemplo literal do que ela cita?                                                             |
| Sistemas   | Legenda só com cartão; nunca cartão com palavra grande?                                                           |
| Som        | Trilha escolhida pela pessoa, ~16 dB abaixo da voz? Som só nos destaques (nada em palavra comum)? A pessoa ouviu? |
| Recorte    | Só nas faixas com algo atrás? Borda limpa em cabelo e mãos?                                                       |
| Final      | Duração e quadros do arquivo batem com o corte? Tamanho avisado?                                                  |

## Limites conhecidos

- Uma referência e um vídeo aprovado. Recursos de ranking (número gigante, lista de 5 itens fixa) e inserts em tela cheia não foram executados.
- Fonte manuscrita substituta.
- Dependência de GPU NVIDIA para o recorte rápido.
- O estilo foi validado com roupa preta e cena escura; outras cenas pedem conferência de contraste.
