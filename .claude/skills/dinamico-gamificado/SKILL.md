---
name: dinamico-gamificado
description: Edita Reels 9:16 de talking head no estilo "dinâmico gamificado" (ref. Ketherin Kaffka, aprovado no vídeo "dinâmico" de 77 s em 21/11/2026). Letterings em três fontes misturadas (sans pesada, serifada itálica verde ou branca, manuscrita digitada), palavras grandes no topo atrás da cabeça, palavra transparente no peito nos closes, cartões arredondados de vídeos de exemplo atrás da pessoa, lista manuscrita que vai sendo preenchida, trecho de citação em preto e branco com voz de telefone, três enquadramentos por corte seco, fala sem respiros com emendas em L-cut, trilha pop e efeito sonoro só nos letterings de destaque. Motor HyperFrames. Use quando pedirem "estilo dinâmico", "dinâmico gamificado", "ranking gamificado", "igual ao vídeo dinâmico", "estilo da Ketherin", "letterings atrás da cabeça com cartões de exemplo", ou mandarem um talking head de roteiro de venda/lista para editar assim, mesmo sem citar a skill.
---

# Dinâmico gamificado

Talking head em que a edição acompanha a fala o tempo todo: quando ela cita exemplos, aparecem cartões de vídeos reais atrás da cabeça; quando fecha uma ideia, as palavras entram grandes no topo e a última linha vem em serifada verde; nos apartes, corte para close com a fala inteira em palavras transparentes no peito. Quase nada "voa": entradas de 5 a 12 quadros, trocas secas, saídas em fade. O ritmo vem dos inserts, das trocas de enquadramento e da fala sem respiros. O som marca só os destaques (letterings verdes, cartões e escrita à mão); palavra comum entra muda.

Fale em português simples. A pessoa não precisa saber nome de efeito.

## Começar

Leia, nesta ordem: `references/regras-vigentes.md` (o que vale hoje, incluindo as correções do dono do estilo), `references/receitas.md` (cada recurso com números) e `references/identidade.md`. O `references/relatorio.md` é o estudo da referência, para consulta; o `references/historico.md` explica decisões antigas e **não** contém regra ativa. `references/validacao.md` diz o que já foi testado.

Peça só o que falta: o bruto e, se houver, os vídeos de exemplo para os cartões e a música. Sem identidade informada, use a padrão.

Ambiente usado na versão aprovada: Windows, Python 3.13 (`numpy`, `faster-whisper`, `torch` com CUDA), FFmpeg 7+, Node com `npx hyperframes` 0.9.70, placa NVIDIA. Confira com `python -c "import numpy, faster_whisper, torch; print(torch.cuda.is_available())"`, `ffmpeg -version` e `npx hyperframes --version`. Sem GPU a transcrição cai para CPU sozinha; o recorte tem alternativa descrita em `scripts/recorte.py`.

`SK` = pasta desta skill. `PROJ` = pasta nova do projeto HyperFrames dentro da pasta do cliente (ex.: `<pasta do bruto>/_edicao/<nome>/hf`). Os scripts guardam os dados em `PROJ/dados`.

## Aplicar a um novo vídeo

1. **Transcrever o bruto:** `python SK/scripts/transcrever.py <bruto> PROJ/dados/palavras.json`. Leia a fala impressa e escolha as tomadas (em regra a última completa de cada frase; confira a ordem pretendida quando houver regravações fora de ordem). Corte da fala o que não combina com a edição (ex.: ela diz "tela dividida" e o vídeo não é) e **avise a pessoa** de cada corte de conteúdo.
2. **Cortar, já sem respiros:** escreva `PROJ/dados/trechos.json` como `[["T1", inicio, fim], …]` (um item por take, com sobra: ~0,15 s antes da primeira palavra e ~0,4 s depois da última, sem encostar na fala vizinha) e rode `python SK/scripts/cortar.py <bruto> PROJ/assets/corte.mp4 PROJ/dados/trechos.json`. O script cola as pontas na voz, tira pausas internas acima de 0,25 s e emenda os takes em L-cut (a fala seguinte entra até 0,1 s antes, só por cima de silêncio). Tem de terminar com `quadros … OK`. Leia o relatório de emendas: `[fim sem sobra]` em fim de frase pede marcar o fim mais tarde. Quarto campo `"pb"` no trecho de citação.
3. **Transcrever o corte:** `python SK/scripts/transcrever.py PROJ/assets/corte.mp4 PROJ/dados/palavras_corte.json`. Confira que nenhuma palavra sumiu. É daqui que saem os tempos dos textos.
4. **Preparar os inserts** em `PROJ/assets/ins/` (comandos em `references/receitas.md`) e copiar `SK/assets/fonts` para `PROJ/assets/fonts`. Copie também um `hyperframes.json` (gere com `npx hyperframes init` numa pasta temporária).
5. **Escrever o plano:** copie `SK/scripts/plano_exemplo.py` para `PROJ/plano.py`, ajuste o `sys.path` para `SK/scripts` e reescreva o conteúdo trecho a trecho seguindo as regras. Cada trecho da fala ganha um recurso (ou nenhum) com motivo. Declare com `recorte(a, b)` só as faixas em que algo passa atrás da pessoa. Rode `python PROJ/plano.py PROJ`; trate todo `AVISO`.
6. **Som:** `python SK/scripts/mix.py PROJ <musica>`. Escolha a música com a pessoa (veja regras).
7. **Recorte:** `python SK/scripts/recorte.py PROJ`.
8. **Conferir:** `npx hyperframes check --json` em `PROJ` (zero erros; os avisos de zona segura, densidade e leitura rápida são esperados neste estilo) e `npx hyperframes snapshot --no-end --keep -o <pasta> --at <tempos>`: olhe pelo menos um quadro por trecho e **um par de quadros em volta de cada emenda** (0,05 s antes e depois) para ver imagem e gráficos trocando juntos. Use a lista de `references/validacao.md`.
9. **Mostrar antes de renderizar.** Se a skill `revisao` existir, registre o projeto nela; senão, mostre o preview (`npx hyperframes preview`) e receba comentários na conversa. Renderize só com aprovação: `npx hyperframes render -o <saida.mp4> --quality delivery`. Depois confira duração, número de quadros e alguns quadros do arquivo.

Sempre que o corte mudar (qualquer trecho alongado ou encurtado), refaça 3, 5, 6 e 7: os tempos de tudo mudam.

## Identidade e adaptação

Padrão: preto/branco/verde `#B5CC52`, Inter Bold, Instrument Serif Italic, Caveat Brush. Trocar cor ou fonte é editar `VERDE` e o CSS em `scripts/motor.py`; ao trocar fonte, remeça larguras (os limites de letras por linha em `references/identidade.md` valem para as fontes padrão). O enquadramento e a posição da cabeça mudam a cada bruto: meça o topo da cabeça antes de posicionar textos no topo (como em `references/receitas.md`).

## Revisão e aprendizado

Registre cada rodada em `PROJ/../revisoes.md`: versão, tempo, o que a pessoa disse, o que foi feito e se virou regra geral ou ajuste só daquele ponto. Comentário ambíguo: pergunte antes. "Ficou cortado" pode ser a voz, o texto ou a troca de cena: verifique os três (ver `references/historico.md`, v2 a v6) em vez de alongar o áudio às cegas. Atualize esta skill só quando a pessoa pedir; correção local não vira regra do estilo sozinha.

## Conferência e limites

- Você não ouve o resultado. Diga isso: volumes saem por medição (trilha ~16 dB abaixo da voz) e a pessoa confirma de ouvido, inclusive cada emenda (entregue os tempos delas).
- A referência é um ranking; o vídeo aprovado é um roteiro de venda. Os recursos de ranking (número gigante de posição, lista de 5 itens) estão descritos mas **não foram executados**.
- Uma única referência e um único vídeo aprovado: trate regras com poucas ocorrências como ponto de partida.
- Fonte manuscrita é substituta (a original não foi identificada).
