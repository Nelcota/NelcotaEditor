# Validação

## Exemplo executado

- **Vídeo:** Reel "formatos virais" (talking head em selfie, 4K vertical, 4min49s de bruto). Resultado: 1080x1920, 30 fps, 79,7 s.
- **Versões:** v1 a v5 no app de revisão; a v5 foi aprovada pela pessoa em 19/11/2026 ("aprovado, pode renderizar") e renderizada.
- **Arquivos do exemplo não acompanham esta skill** (bruto, vídeos da cliente e o render ficaram no projeto de origem).

## O que foi conferido

| Item                              | Como                                                      | Resultado                                                                                                                          |
| --------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Cortes de fala                    | Transcrição do vídeo cortado + `conferir_corte.py`        | Nenhum vão com fala não reconhecida na versão final. **Ninguém ouviu por máquina; a pessoa aprovou ouvindo.**                      |
| Legenda (caixa, posição, largura) | Reproduzida sobre os quadros da referência                | Coincide; a diferença visível é o desenho das letras (fonte diferente)                                                             |
| Entrada da seta                   | Quadro a quadro contra a referência                       | Modo de entrada igual; desenho aproximado                                                                                          |
| Zoom da tela cheia                | Medido na referência em 144 quadros                       | +12 % em 2,4 s, linear                                                                                                             |
| Projeto HyperFrames               | `npx hyperframes check` (0.9.70)                          | Sem erros. Avisos de estrutura (arquivo grande, muitos elementos) e, com a legenda baixa, `outside_safe_zone`                      |
| Quadros                           | `snapshot` nos pontos característicos e em cada alteração | Conferidos visualmente a cada versão                                                                                               |
| Render final                      | ffprobe, volumedetect e 6 quadros                         | 1080x1920, 30 fps, H.264 + AAC, voz+música com média −16,6 dB e pico −1,4 dB                                                       |
| Scripts desta skill               | Rodados numa cópia do projeto em 25/11/2026               | `pedacos.json`, `index.html` e `legendas.html` idênticos aos do projeto aprovado; check sem erros; b-rolls reencodados com libx264 |

## Limites conhecidos

- **Enquadramento:** o painel de baixo mostra metade da altura do bruto. Com selfie fechado o rosto fica grande e a testa pode encostar na legenda. O ideal é um bruto com a pessoa mais afastada e folga acima da cabeça.
- **Posição dos olhos:** estimada por cor de pele, uma vez por frase. Não acompanha a pessoa se ela se mexe muito dentro da frase e erra quando a mão cobre o rosto.
- **Desfoque de texto:** faixa fixa no terço de baixo do painel de cima; não detecta texto.
- **Borrão de rosto:** retângulo fixo; serve para rosto parado (selfie). Rosto que se move precisa de rastreio, que não existe aqui.
- **Seta rastreada:** não reproduzida.
- **Fonte original da referência:** não identificada.
- **Som da referência:** medido, não ouvido. Não foi detectada trilha nem efeito no original; música e efeitos desta skill são pedido da pessoa.
- **Exemplos da internet:** só um trecho foi usado no vídeo aprovado (caixinha de perguntas, YouTube). TikTok e Instagram não chegaram a ser testados como fonte. As condições de uso desse trecho não foram conferidas.
- **Qualidade:** o vídeo final passa por três codificações (cópia 1080p, corte, render). Para entrega mais limpa, cortar direto do bruto original.
- **Ambiente testado:** Windows 11, Python 3.13, ffmpeg com `-/filter_complex`, HyperFrames 0.9.70. Não testado em Mac ou Linux.

## Critérios para conferir um vídeo novo

1. `conferir_corte.py` termina com "vãos com fala não reconhecida: 0".
2. Cada imagem do painel de cima mostra o que a frase diz; nenhuma é desconhecida.
3. Nenhum quadro preto; nenhum rosto de terceiro nítido.
4. Legenda legível em todos os quadros, fora da boca na tela cheia, sem texto de exemplo encostado nela.
5. Tela cheia só na virada, na piada e no CTA.
6. Música sem voz, abaixo da fala; cada efeito cai na palavra certa.
7. `check` sem erros antes de mostrar; render só depois da aprovação.
