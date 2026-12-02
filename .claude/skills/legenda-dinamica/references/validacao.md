# Validação

## Exemplo executado

- **Bruto:** um talking head dentro de um carro, de dia, 576×1024, 30 fps, 92,9 s, já com faixa central 576×324 e pretos. O arquivo não acompanha a skill.
- **Entrega aprovada:** versão 6 — 1080×1920, 30 fps, 64,5 s, −15,2 LUFS, pico −1,0 dBTP.
- **Ferramentas:** Windows 11, Python 3.13 com faster-whisper e numpy, ffmpeg, HyperFrames 0.9.70 (GSAP 3.15), app de revisão local.

## Aprovado pela pessoa

| O quê                                                                        | Em qual versão | Como            |
| ---------------------------------------------------------------------------- | -------------- | --------------- |
| Cortes, texto, pontuação, entradas palavra por palavra, deslize com desfoque | v004           | "está aprovado" |
| Música instrumental e volume                                                 | v006           | "Ficou bom"     |

A pessoa aprovou vendo o vídeo inteiro. Ela não comentou item por item, então a aprovação cobre o conjunto, não cada parâmetro isolado.

## Conferido tecnicamente (por quem montou)

- **Pausas:** medidas com detector de fala no vídeo cortado. v001: 17 acima de 0,2 s (até 1,05 s). v004: 9 pausas, maior 0,16 s.
- **Composição:** `npx hyperframes check` sem erros (um aviso de "muitos elementos no arquivo de legendas", aceito).
- **Quadros vistos:** 16 quadros espalhados da v001 (posição e leitura); entradas quadro a quadro de dois blocos na v003 ("papel higiênico" vindo da esquerda, "TikTok Shop." vindo da direita); palavra por palavra em um bloco e uma legenda corrida na v004; 4 quadros do arquivo final.
- **Som:** volume medido (LUFS e pico). Música ≈17 dB abaixo da voz por diferença de sinais.
- **Scripts desta skill:** executados de ponta a ponta num projeto novo com o mesmo bruto (`iniciar`, `transcrever`, `cortar`, `volume_musica`, `gen`, `hyperframes lint`). O corte deu a mesma duração e as mesmas pausas; as legendas geradas saíram iguais às da versão aprovada. Os saltos de enquadramento automáticos deram 29 (a versão aprovada tinha 32, escolhidos à mão), com planos de 0,6 a 3,5 s. Esse resultado automático não foi renderizado nem visto pela pessoa.

## Música por tema (acrescentado depois da entrega)

- As oito faixas de `assets/musicas/` foram **medidas** (duração, volume, trecho cheio). Só "Memory Reboot" foi usada num vídeo e aprovada pela pessoa.
- `musica.py` foi executado num projeto de teste com o mesmo bruto, em mais de um clima; nenhum desses resultados foi renderizado nem ouvido.
- A tabela tema → clima é critério de quem montou a skill a partir do pedido da pessoa; ela ainda não viu um vídeo divertido, de suspense, de história ou de dica rápida feito com a skill.

## Não conferido

- **Nada foi ouvido.** Emendas, respirações sob a palavra seguinte e a ausência de voz na música foram medidas ou presumidas, não escutadas por quem montou. A pessoa ouviu e aprovou o resultado final.
- Nem todos os 16 blocos foram vistos quadro a quadro; todos usam o mesmo código.
- A entrada "negrito sozinho vindo de baixo" e as regulares "descendo de cima" não foram vistas em tira de quadros isolada.

## Provisório

- **Um único bruto.** Não houve teste com outro vídeo, outra pessoa, imagem noturna, bruto em quadro cheio (sem pretos) nem faixa mais alta. A escala de tamanhos por altura de faixa e a opção `lado_alto: "direita"` existem no script mas nunca foram renderizadas.
- **Critérios de quem montou**, não confirmados um a um pela pessoa: proporção e escolha de quais blocos são animados ou secos; tabela de direção das entradas; saltos extras de enquadramento; sombra no texto; tamanho reduzido do texto para faixa de 608 px.
- **Sincronia:** os tempos de palavra vêm da transcrição e podem variar alguns quadros; rodar a transcrição de novo pode mudar a contagem de palavras em uma ou duas, o que desloca os índices do plano.
- **Nitidez:** o bruto do exemplo tinha 576 px de largura; ampliado para 1080 e com zoom de até 1,2, fica macio. Com bruto em resolução maior isso não deve ocorrer, mas não foi testado.
- **Fonte:** a família Helvetica foi confirmada por comparação visual de letras; o corte exato (Helvetica, Neue ou Now) não foi determinado.
