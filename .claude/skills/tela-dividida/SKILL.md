---
name: tela-dividida
description: Edita Reels 9:16 de talking head no estilo "tela dividida com legenda na emenda" (ref. Julio Mulati; aplicado e aprovado em 19/11/2026 no vídeo "formatos virais"). Tela dividida ao meio o tempo todo, com vídeos de exemplo em cima e a pessoa falando embaixo; legenda de uma palavra por vez em caixa branca exatamente sobre a emenda (Inter SemiBold, entrada espremida de 0,05 s); seta vermelha desenhada quando a fala aponta algo; tela cheia com zoom lento na frase de virada, na piada e no CTA; só corte seco; música instrumental baixa e efeitos sonoros ligados à fala. Use quando pedirem "tela dividida", "tela dividida com legenda na emenda", "estilo do Julio Mulati", "vídeo em cima e a pessoa embaixo com legenda no meio", ou mandarem um talking head que cita exemplos e pedirem esse estilo, mesmo sem citar a skill. Monta em HyperFrames e abre no app de revisão antes de renderizar.
---

# Tela dividida com legenda na emenda

A tela fica dividida ao meio: em cima passa a imagem do que está sendo dito, embaixo a pessoa fala. Em cima da linha que separa as duas metades fica uma legenda de **uma palavra por vez**, em caixinha branca. Tudo troca em corte seco. É um estilo simples de montar; o que dá trabalho é **cortar bem a fala** e **achar a imagem certa para cada frase**.

## Começar

Leia, nesta ordem:

1. `references/regras-vigentes.md`: o que a pessoa corrigiu e aprovou. **Vale mais que o relatório quando os dois discordam.**
2. `references/receitas.md`: medidas, tempos e o formato do `projeto.json` que os scripts leem.
3. `references/validacao.md`: o que já foi testado e os limites conhecidos.

`references/relatorio.md` é o estudo da referência (evidências e medidas); `references/historico.md` conta de onde veio cada regra e não contém regras ativas a mais.

Peça só o bruto e o que faltar. Sem identidade informada, use a padrão (caixa branca, texto preto, Inter SemiBold, seta vermelha). Fale em português simples, sem vocabulário de edição.

**Dependências (confira antes):** Python 3 com `numpy` e `opencv-python`; `ffmpeg` 7+ (os scripts usam `-/filter_complex`); HyperFrames (`npx hyperframes --version`, testado na 0.9.70); um transcritor que devolva tempo por palavra em português. O app de revisão (skill `revisao`) é opcional: sem ele, mostre o preview do HyperFrames e receba os comentários pela conversa.

## Aplicar a um novo vídeo

Trabalhe numa pasta do projeto (ex.: `_clonador/<nome>/`). Os scripts leem e gravam tudo ali.

1. **Preparar o bruto.** Gere uma cópia 1080x1920 (H.264, keyframe a cada 15 quadros) e transcreva o bruto palavra por palavra. Avise se o enquadramento for fechado demais (ver limites em `validacao.md`).
2. **Escolher as tomadas.** Leia a transcrição inteira e fique com a **última tomada boa de cada frase**. Escreva os trechos em `projeto.json` (`trechos`).
3. **Cortar e conferir, sempre os dois.** Rode `scripts/cortar.py`, transcreva **o vídeo já cortado** e rode `scripts/conferir_corte.py`. Todo vão marcado como "REPETIÇÃO PROVÁVEL" precisa ser investigado e corrigido antes de seguir. A transcrição do bruto esconde recomeços de frase; só esta conferência os mostra.
4. **Decupar.** Para cada frase do corte, defina a imagem do painel de cima seguindo as regras de escolha (exemplo que casa com o tema; vídeos da própria pessoa; vídeos da internet com prévia para a pessoa aprovar). Marque onde entra tela cheia, seta, efeito sonoro e a música.
5. **Montar.** Preencha `fontes`, `broll`, `setas`, `sfx`, `musica` no `projeto.json` e rode `scripts/montar.py`. Ele gera o projeto HyperFrames em `hf/`.
6. **Conferir.** `npx hyperframes check --json` sem erros, depois `npx hyperframes snapshot --at <tempos>` nos pontos característicos e em tudo que mudou. Olhe os quadros: tela preta, rosto de terceiro sem borrão, legenda em cima da boca na tela cheia e texto do vídeo de exemplo encostado na legenda são os defeitos que mais aparecem.
7. **Mostrar para revisão antes de renderizar.** Registre no app de revisão (skill `revisao`) ou abra o preview. Diga o que foi feito, o que você não conseguiu conferir (você não ouve o áudio) e o que depende da pessoa.
8. **Renderizar só com aprovação.** `npx hyperframes render --quality delivery -o <saída>`. Depois confira o MP4 (duração, resolução, volume, alguns quadros).

## Identidade e adaptação

Padrão: caixa branca, texto preto, Inter SemiBold 57 px, seta vermelha com contorno preto. Fonte, peso, corpo e cores são trocáveis em `identidade` no `projeto.json`. Ao trocar a fonte, mantenha a caixa com 87 px de altura e uns 15 px de respiro entre a letra e a borda, e confira num quadro. A posição da legenda (sobre a emenda) e a divisão 952/968 são o estilo: não mude sem a pessoa pedir.

## Revisão e aprendizado

Mantenha na pasta do projeto um `estado.md` (versão atual, o que está pendente) e anote cada correção com tempo, pedido nas palavras da pessoa e o que foi feito. Um comentário vale para aquele ponto; só vira regra geral se a pessoa disser ou se repetir. Comentário ambíguo ("não gostei", "melhora isso"): pergunte citando o tempo. Atualize esta skill só quando a pessoa pedir.

## Conferência e limites

- Você não ouve: cortes, música e efeitos são conferidos por transcrição e medida. Diga isso à pessoa.
- Nunca use um vídeo sem saber o que ele mostra e quem aparece. Nome de arquivo não é descrição.
- Vídeo de terceiros: mostrar a prévia, borrar o rosto, registrar origem e autor, e avisar que as condições de uso precisam ser conferidas antes de publicar.
- A seta que acompanha um alvo em movimento existe na referência, mas **não foi reproduzida**. Só a seta parada está pronta.

Leia `references/validacao.md` para o que já foi testado.
