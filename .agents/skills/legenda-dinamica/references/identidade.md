# Identidade

## Padrão

| Item                             | Valor                                                                                              | Origem                                                       |
| -------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Quadro                           | 1080×1920, 30 fps, fundo preto                                                                     | referência                                                   |
| Faixa de imagem                  | largura total, centrada na altura; 938 px de altura na referência, 608 px (16:9) no vídeo validado | referência / adaptação                                       |
| Fonte regular                    | Helvetica Regular                                                                                  | referência (família confirmada visualmente; corte exato não) |
| Fonte do negrito                 | Helvetica Neue Bold                                                                                | referência                                                   |
| Cor do texto                     | branco RGB 252, 251, 253                                                                           | referência                                                   |
| Espaço entre letras              | −3 % no regular, −3,5 % no negrito                                                                 | referência                                                   |
| Caixa de fundo, contorno, brilho | nenhum                                                                                             | referência                                                   |
| Sombra                           | nenhuma em imagem escura; sombra suave escura em imagem clara                                      | adaptação (ver abaixo)                                       |
| Texto regular                    | 78 px com faixa de 938 px; 60 px (bloco) e 64 px (legenda) com faixa de 608 px                     | referência / adaptação                                       |
| Negrito                          | 80–120 px na referência; 76–104 px com faixa de 608 px                                             | referência / adaptação                                       |
| Entrelinha do bloco              | ≈0,93 × o tamanho regular; a linha do negrito tem altura 1 e 6–8 px de respiro                     | referência                                                   |
| Música                           | instrumental viral, ~17 LU abaixo da voz                                                           | pessoa                                                       |

## Adaptações já usadas (não vêm da referência)

- **Sombra:** a referência é noturna e o branco se lê sozinho. Em bruto de dia, com roupa ou janela clara, o texto some. Use `text-shadow: 0 0 30px rgba(0,0,0,.85), 0 0 12px rgba(0,0,0,.6), 0 1px 4px rgba(0,0,0,.45)`. Em imagem escura, desligue (`"sombra": false`).
- **Lado do bloco alto:** na referência fica à direita, ao lado do rosto. Coloque no lado livre do quadro; se o rosto está à direita, o bloco vai à esquerda.
- **Tamanho:** o `gen.py` escala o texto com a altura da faixa, entre os dois casos medidos (608 px → 60 px; 938 px → 78 px).

## O que a pessoa pode trocar

Fonte, cor do texto, música, lado do bloco alto e altura da faixa. Ao trocar a fonte, reveja no preview a largura das linhas (o limite de ~17 letras por linha regular vale para Helvetica a 60 px) e os tamanhos do negrito.

## O que é o estilo e não muda sem pedido explícito

Faixa com pretos, fala sem pausa, salto de enquadramento em cada corte, texto palavra por palavra com pontuação, uma palavra em negrito por bloco, ausência de B-roll, transição, emoji e efeito sonoro.

## Fontes no pacote

Helvetica e Helvetica Neue são comerciais e **não** estão incluídas. `iniciar.py` procura `Helvetica.ttf` e `HelveticaNeueBold.otf` nas pastas de fontes do sistema e do usuário e copia para o projeto. Se a pessoa usar outros arquivos, aponte-os em `config.json` (`fonte_regular`, `fonte_negrito`). Sem as fontes, o texto sai em Inter e isso deve ser dito na entrega.
