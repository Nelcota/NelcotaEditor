# Receitas

Números da versão aprovada (v004 de imagem, v006 de som). "Quadro" = 1/30 s. Os scripts em `scripts/` já executam tudo isto; esta página é para entender, ajustar e refazer em outra ferramenta.

## REC-01 — Fala apertada com L-cut (`cortar.py`)

**Quando:** sempre, no vídeo inteiro.

1. Detecte a fala (Silero VAD do faster-whisper, limiar 0,5, silêncio mínimo 80 ms, sem margem).
2. Cada trecho de fala vira um trecho de **imagem** com folga de 0,02 s antes e 0,03 s depois.
3. Trechos separados por menos de 0,11 s ficam juntos (não corte).
4. Tire as repetições de fala (`retakes`) e garanta as palavras baixas (`protege`).
5. Arredonde início e fim de cada trecho para o quadro e cole os trechos de imagem em sequência.
6. **Som em L-cut:** o áudio de cada trecho começa até 0,03 s antes e vai até 0,10 s depois do trecho de imagem, limitado pelo começo da fala seguinte, com fade de entrada e de saída. Cada áudio é posicionado no tempo do seu trecho e todos são somados. A cauda de um trecho toca por baixo do começo do seguinte.
7. Meça as pausas no resultado com o mesmo detector. Maior pausa no vídeo validado: 0,16 s (antes do corte havia pausas de até 2,2 s).

**Cuidados:** o detector pode perder palavra sussurrada (ponha em `protege`); os tempos de palavra da transcrição esticam para dentro das pausas, então nunca corte pelos tempos de palavra.

## REC-02 — Salto de enquadramento (`gen.py`)

**Quando:** em toda emenda da REC-01 e nas viradas de frase de trechos longos.

- A imagem da faixa muda de escala de uma vez, sem transição: ciclo 1,0 → 1,16 → 1,04 → 1,2.
- O ponto fixo do zoom é o rosto (`origem_zoom`, em % da faixa), para a cabeça não sair do quadro.
- Dois saltos nunca ficam a menos de 0,45 s; se houver emenda nesse intervalo, a emenda ganha.
- Saltos extras: quando o plano passaria de ~2,2 s e começa um novo trecho de texto, 2 quadros antes da palavra.
- Vídeo validado: 32 saltos em 64,5 s, planos de 0,6 a 3,4 s.

## REC-03 — Legenda corrida

**Quando:** todo trecho que não é bloco de destaque.

- Uma linha, centrada na largura, no centro-baixo da faixa (linha de base a ≈71 % da altura da faixa).
- 1 a 3 palavras por trecho; o trecho termina na pontuação.
- As palavras aparecem uma a uma, secas, no instante falado menos 0,03 s. A linha inteira já ocupa o lugar desde o início, então nada se desloca.
- O trecho some quando o próximo texto entra.

## REC-04 — Bloco de destaque

**Quando:** frase com uma palavra que merece peso; ≈1 a cada 3–5 s.

**Forma:** 2 a 4 linhas; linhas regulares de até ~17 letras; uma linha (ou palavra dentro da linha) em negrito maior.

**Posição** (alterne entre as duas):

- **Alto:** encostado à esquerda (ou ao lado livre do quadro, longe do rosto), alinhado à esquerda, começando ≈28 px abaixo do topo da faixa.
- **Baixo:** centrado na largura, na parte de baixo da faixa, em "escadinha": linhas antes do negrito alinhadas à esquerda do bloco, linhas depois alinhadas à direita.

**Tempo:** o bloco começa na primeira palavra e fica até o próximo texto entrar. Cada palavra entra no instante falado menos 0,03 s.

**Entrada animada (REC-04a):**

| Palavra                          | De onde         | Distância | Desfoque  | Duração                                             | Curva      |
| -------------------------------- | --------------- | --------- | --------- | --------------------------------------------------- | ---------- |
| Negrito, bloco alto              | esquerda        | 70 px     | 10 px → 0 | 0,8 × tempo falado da palavra, entre 8 e 15 quadros | expo.out   |
| Negrito, bloco baixo             | direita         | 70 px     | 10 px → 0 | idem                                                | expo.out   |
| Negrito sozinho na última linha  | baixo           | 46 px     | 10 px → 0 | idem                                                | expo.out   |
| Regular, linha antes do negrito  | baixo           | 30 px     | 5 px → 0  | 8 quadros (0,27 s)                                  | power3.out |
| Regular, linha depois do negrito | cima            | 28 px     | 5 px → 0  | 8 quadros                                           | power3.out |
| Regular na linha do negrito      | lado do negrito | 36 px     | 5 px → 0  | 8 quadros                                           | power3.out |

Opacidade vai de 0 a 1 na mesma duração. A palavra entra inteira: sem recorte, sem máscara.

**Entrada seca (REC-04b):** cada palavra aparece inteira em 1 quadro, no instante falado.

**Tamanho do negrito** (para faixa de 608 px; escala junto com a faixa): até 6 letras 104 px; 7–9 letras 96 px; 10–12 letras 86 px; mais que isso 76 px.

## REC-05 — Trilha

1. Decida o clima pelo tema do vídeo (`musicas.md`) e rode `musica.py --projeto <pasta> --clima <clima>`. Ele escolhe, no banco da skill, a primeira faixa do clima cujo trecho cheio cobre o vídeo.
2. O início (`inicio`, em segundos da faixa) já vem do catálogo: é onde a faixa ganha corpo, medido pela energia a cada 2 s.
3. Volume: voz medida no `base.mp4` menos 17 LU: `volume = 10^((LUFS_voz − 17 − LUFS_música)/20)`. Para faixa de fora do banco, `volume_musica.py` faz a mesma conta e sugere o início.
4. Fade de 0,3 s na entrada e 1,2 s na saída; a música acaba junto com o vídeo.

Vídeo validado: "Memory Reboot – VOJ, Narvent", a partir dos 8 s, volume 0,06; final em −15,2 LUFS, pico −1,0 dBTP.

## Como escrever o `plano.py`

```python
PLANO = [
 B('alto', 'fade', 0, [r('Tem gente', 2)], [r('vendendo até', 2)], [b('papel higiênico', 2)], [r('em live', 2), r('do TikTok,', 2)]),
 R(10, ('e você ainda', 3), ('acha que', 2)),
 B('baixo', 'seco', 15, [r('TikTok'), r('é só', 2)], [b('dancinha?')]),
]
```

- `B(posição, modo, índice_da_primeira_palavra, linha, linha, ...)` — posição `'alto'` ou `'baixo'`; modo `'fade'` (animado) ou `'seco'`. Cada linha é uma lista de `r('texto', n)` (regular) e `b('texto', n)` (negrito), onde `n` é quantas palavras faladas aquele texto cobre.
- `R(índice_da_primeira_palavra, ('texto', n), ...)` — cada par é um trecho de legenda corrida.
- Os índices são os da lista que o `cortar.py` imprime. O plano tem de cobrir todas as palavras, sem pular nem repetir; o `gen.py` para com erro se não cobrir.
- O texto escrito pode diferir da transcrição (pontuação, correção, maiúscula), mas precisa ter o mesmo número de palavras que `n`. Agrupar em `('e você ainda', 3)` é só conveniência de escrita: na tela cada palavra entra sozinha.
