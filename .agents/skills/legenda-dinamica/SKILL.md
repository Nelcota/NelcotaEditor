---
name: legenda-dinamica
description: Edita Reels 9:16 de talking head no estilo "legenda dinâmica" — imagem numa faixa horizontal no meio do quadro preto, fala apertada quase sem pausa com L-cut, cortes secos com salto de enquadramento, legenda Helvetica branca palavra por palavra com pontuação, blocos de destaque com uma palavra em negrito que entra deslizando com desfoque, e música instrumental baixa. Use quando pedirem "legenda dinâmica", "estilo legenda dinâmica", "estilo faixa cinema", "igual ao vídeo do Benchimol", "igual ao formato genérico", "cortes dinâmicos sem pausa com legenda na tela", ou mandarem um talking head para editar desse jeito, mesmo sem citar a skill.
---

# Legenda dinâmica

Vídeo vertical em que a pessoa fala dentro de uma faixa horizontal de imagem, com preto em cima e embaixo, como um filme. A fala não respira: toda pausa é cortada e cada corte troca o enquadramento. O texto acompanha a fala palavra por palavra, branco, limpo, e de tempos em tempos vira um bloco maior com uma palavra forte em negrito. Não há B-roll, transição, emoji nem efeito sonoro; só a voz e uma música instrumental baixa.

## Começar

Leia nesta ordem, antes de tocar no bruto:

1. `references/regras-vigentes.md` — as regras atuais, já sem contradições. É o que vale.
2. `references/receitas.md` — como executar cada recurso, com números.
3. `references/identidade.md` — fonte, tamanhos, posições e o que pode mudar.
4. `references/musicas.md` — como escolher a música pelo tema do vídeo e quais faixas a skill traz.

`references/relatorio.md` é o estudo da referência, para consultar evidência. `references/historico.md` explica como as regras nasceram e o que foi rejeitado; **nada ali é regra ativa**. `references/validacao.md` diz o que já foi testado de verdade.

Peça só o bruto. Se a pessoa não disser fonte, cor ou música, use o padrão de `identidade.md`. Fale em linguagem simples, sem exigir vocabulário de edição.

## O que precisa estar instalado

- `ffmpeg` e `ffprobe` no PATH.
- Python 3.10+ com `numpy` e `faster-whisper` (`python -m pip install faster-whisper numpy`).
- Node com `npx hyperframes` (testado na 0.9.70). Leia a skill `hyperframes` se ela existir no ambiente.
- Fontes Helvetica Regular e Helvetica Neue Bold instaladas na máquina. Elas não vêm no pacote (são comerciais). Sem elas, `iniciar.py` avisa e o texto sai em Inter, que é parecida mas não igual: diga isso à pessoa.

Confira com `python scripts/iniciar.py --checar`.

## Aplicar a um novo vídeo

Os scripts ficam em `scripts/` desta skill. Rode-os com a pasta do projeto em `--projeto` (uma pasta de trabalho ao lado do bruto, por exemplo `<pasta do bruto>/_legenda_dinamica/<nome>`). Nunca altere o bruto.

1. **Preparar.** `python scripts/iniciar.py --projeto <pasta> --bruto <video>` cria o projeto HyperFrames vertical, copia as fontes, extrai o áudio e grava `config.json`.
2. **Transcrever.** `python scripts/transcrever.py --projeto <pasta>` grava `bruto/palavras.json` com o tempo de cada palavra.
3. **Olhar o bruto.** Gere uma folha de quadros e veja: onde está a pessoa, se o vídeo já vem com faixa e pretos, se é dia ou noite. Ajuste em `config.json`: `faixa` (recorte da imagem no bruto), `origem_zoom` (ponto do rosto, para o zoom não cortar a cabeça) e `sombra` (ligada em imagem clara).
4. **Achar repetições de fala.** Leia a transcrição inteira. Frase dita duas vezes, tentativa abandonada e erro corrigido entram em `retakes` (tempo do bruto, início e fim), ficando a melhor tentativa. Palavra dita muito baixo que o detector pode perder entra em `protege`.
5. **Cortar.** `python scripts/cortar.py --projeto <pasta>` aperta a fala com L-cut (receita REC-01), gera `hf/assets/base.mp4` e `bruto/mapa_tempos.json`, e imprime as pausas que sobraram e a lista de palavras numeradas. A maior pausa tem de ficar em até ~0,15–0,2 s. Se ficar maior, ou se o corte comer palavra, ajuste `retakes`/`protege` e rode de novo.
6. **Escrever o plano de texto.** Copie `scripts/plano_exemplo.py` para `<pasta>/plano.py` e escreva o texto do vídeo inteiro, seguindo `regras-vigentes.md` (pontuação, uma palavra em negrito por bloco, mistura de entradas). Cada palavra falada aparece uma vez, na ordem.
7. **Música pelo tema.** Leia a transcrição e decida o clima do vídeo (motivacional, divertido, suspense, historia ou rapido) seguindo `references/musicas.md`. Rode `python scripts/musica.py --projeto <pasta> --clima <clima>`: ele pega a faixa do banco da skill (`assets/musicas/`), calcula o volume e grava em `config.json`. Diga à pessoa qual clima e qual música escolheu e por quê; se o script imprimir uma linha de crédito, repasse-a na entrega.
8. **Gerar.** `python scripts/gen.py --projeto <pasta>` escreve `hf/index.html` e `hf/compositions/legendas.html`. Depois, na pasta `hf`: `npx hyperframes check --json` (zero erros).
9. **Conferir** quadros reais com `npx hyperframes snapshot --at <tempos>`: leitura do texto sobre a imagem, texto dentro da faixa, cabeça inteira nos planos com zoom, e pelo menos uma entrada de cada tipo quadro a quadro (ver "Conferência e limites").
10. **Mostrar antes de renderizar.** Abra o preview para a pessoa (app de revisão, se existir no ambiente; senão `npx hyperframes preview`). Só renderize (`npx hyperframes render -q delivery -o <saida.mp4>`) quando ela aprovar. Depois do render, meça duração e volume do arquivo.

Você não ouve o áudio. Diga isso sempre que entregar uma versão: emendas e volume da música foram medidos, não escutados.

## Identidade e adaptação

O padrão é o de `references/identidade.md`. Fonte, cor do texto e música podem ser trocadas quando a pessoa pedir; ritmo de corte, palavra por palavra, pontuação e ausência de B-roll são o estilo e não mudam sem pedido explícito. Ao mudar fonte ou altura da faixa, reveja quebras de linha e tamanhos no preview; não deforme letras para caber.

## Revisão e aprendizado

Guarde na pasta do projeto:

- `revisoes.md` — cada rodada: frase da pessoa, o que mudou, em qual versão.
- `regras_projeto.md` — só o que vale para este vídeo e difere desta skill.

Correção de um ponto do vídeo ("esse bloco aqui") é local. Correção sobre o jeito de fazer ("sempre", "as entradas têm que…") vale para o vídeo inteiro. Não altere os arquivos desta skill por causa de uma correção local; atualize a skill só quando a pessoa pedir.

Se um comentário não disser o que mudar, pergunte citando o tempo. A ferramenta de revisão externa é opcional: preview e conversa bastam.

## Conferência e limites

Antes de mostrar uma versão, confira:

- **Pausas:** maior pausa medida no vídeo cortado ≤ ~0,2 s; nenhuma emenda de 1–2 quadros.
- **Texto:** todas as palavras faladas na tela, com vírgula, ponto, dois-pontos e interrogação; maiúscula no início de frase; nenhuma quebra junta o fim de uma frase com o começo da outra.
- **Entradas:** palavra por palavra, sem grupo entrando junto; nenhuma palavra "abrindo" por recorte; blocos animados e secos misturados.
- **Leitura:** branco legível em todos os quadros conferidos; texto inteiro dentro da faixa.
- **Som:** música do clima que combina com o tema, sem voz, ~17 LU abaixo da fala; arquivo final perto de −15 LUFS e pico abaixo de −1 dBTP.

Limites reais: testado em um único bruto; a direção das entradas por bloco e a proporção fade/seco são critérios de quem montou a skill, ainda não confirmados em outros vídeos; a transcrição pode adiantar ou atrasar palavras em alguns quadros. Detalhes em `references/validacao.md`.
