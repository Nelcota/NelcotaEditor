---
name: ranking-v2
description: >-
    Edita Reels 9:16 de ranking com talking head no estilo "ranking V2" (versão clara, sem amarelo): grade de
    números em selos brancos fixa no alto, card do item que dá um "pop" no peito quando o nome é dito e cai na
    casa da nota no instante em que a pessoa fala o número, legenda branca discreta de uma linha, headline fixa
    em letra branca com traçado preto e sem tarja atrás, e chamada final entre colchetes no mesmo tratamento,
    tudo na fonte Classic do Instagram e dentro da zona segura. Câmera parada, sem zoom, sem B-roll, fala sem respiros com
    os takes emendados em L-cut, trilha baixa. Use quando pedirem "ranking V2",
    "ranking v2", "ranking branco", "ranking sem a tarja amarela" ou "ranking com letra branca e contorno". Para
    o ranking amarelo com tarja, use a skill ranking. Não use para rankings com tela dividida e painel ilustrado nem para vídeos sem nota
    falada por item.
---

# Ranking V2

Mesma edição da skill ranking, com outra identidade: selos dos números brancos em vez de amarelos, e headline
e chamada final em letra branca com traçado preto, sem nenhuma forma atrás. Cortes, card, legenda, zona
segura e fonte são iguais.

Vídeo de ranking ao vivo. Uma voz fora de quadro diz o nome de um item, a imagem dele aparece num card no peito
de quem apresenta, a pessoa dá a posição, e nesse instante o card some e a imagem aparece na casa daquele número,
numa grade que fica no alto da tela. Quem assiste fica até o fim para ver a grade completar.

A edição é simples de propósito: quatro camadas (grade, card, legenda, headline) e um único movimento, o pop do
card. Não acrescente zoom, B-roll, transições ou palavra colorida para "dar ritmo".

Fale em português simples com a pessoa e execute a parte técnica.

## Começar

Leia `references/regras-vigentes.md` e `references/receitas.md` antes de editar. `references/relatorio.md` tem o
estudo da referência com as medidas; `references/historico.md` explica de onde veio cada decisão e não traz
regras extras; `references/validacao.md` diz o que já foi testado.

Peça só o que faltar:

- o bruto (alguém dita os itens, a pessoa dá a posição de cada um);
- uma imagem para cada item, ou a autorização para buscar (veja "Imagens dos cards" nas regras);
- a headline, se a pessoa quiser escolher; sem isso, escreva uma de duas linhas e avise que pode ser trocada;
- a música, se a pessoa tiver preferência.

Sem identidade fornecida, use a da V2: branco e preto, sem cor de destaque.

## Ferramentas

- **FFmpeg** e **Python 3** para cortar a fala sem respiros (`scripts/cortar.py`) e conferir se nenhuma palavra
  foi comida (`scripts/conferir_palavras.py`). Pillow (`pip install pillow`) deixa o ajuste da tarja exato; sem
  ele o gerador estima a largura do texto.
- **HyperFrames** (`npx hyperframes`, testado na versão 0.9.70) para a composição (`scripts/gerar.py` escreve o
  `index.html`). Se existir uma skill `hyperframes` instalada, carregue-a para as regras de composição.
- Uma transcrição com tempo por palavra, no formato `[[inicio, fim, "palavra"], ...]`. Qualquer transcritor
  serve (Whisper modelo `medium` em português foi o usado; o `small` errou nomes).
- **Revisor** (skill `revisao`), se instalado, para a pessoa comentar antes do render. Sem ele, mostre a prévia
  do HyperFrames e receba os comentários na conversa.

Confira o que está disponível antes de começar e diga o impedimento concreto se faltar algo. Não instale nada
sem pedir.

## Aplicar a um novo vídeo

Trabalhe numa pasta `_ranking/` dentro do projeto da pessoa e mantenha `estado.md` atualizado nela.

1. **Conferir o bruto.** Duração, formato, fps. Faça uma cópia leve 1080×1920 e uma folha de quadros. Veja se há
   espaço livre acima da cabeça para a grade e se o peito está visível para card e legenda.
2. **Transcrever o bruto inteiro** com tempo por palavra. Leia tudo antes de cortar: brutos desse formato têm
   tomadas repetidas, risadas e combinações entre os dois ("volta, fala de novo").
3. **Escolher as tomadas.** Para cada item: a melhor tomada do nome (voz de quem pergunta) e a resposta completa
   com a posição. O nome pode ter sido gravado depois da resposta; monte nome → resposta. Leia
   "Cortes" nas regras, principalmente sobre repetição dentro da frase.
4. **Cortar a fala, já sem respiros.** Escreva `trechos.json` (`[["nome1", inicio, fim], ...]`, na ordem
   final, um item por fala de cada pessoa) marcando cada trecho **com sobra**: começo ~0,15 s antes da primeira
   palavra e fim ~0,4 s depois da última, sempre dentro do silêncio. Rode
   `python scripts/cortar.py <bruto> montagem.mp4 trechos.json`. O script tira todo silêncio acima de 0,25 s de
   dentro de cada trecho, encosta as pontas na voz e emenda um trecho no outro em L-cut. **Leia o relatório**:
   nenhuma linha pode ficar com "ATENÇÃO" (ver "Cortes" nas regras).
5. **Transcrever a montagem** (não reaproveite os tempos do bruto), rodar
   `python scripts/conferir_palavras.py <texto dos trechos escolhidos> <transcrição da montagem>` e corrigir o
   texto das legendas. Depois meça os silêncios que sobraram na montagem: não pode haver trecho em que ninguém
   fala por mais de ~0,3 s.
6. **Preparar os cards.** Uma imagem quadrada (480×480 basta) por item, com rosto de terceiros desfocado.
7. **Escrever `projeto.json`** (modelo em `assets/projeto.exemplo.json`): tempo em que cada card entra (nome
   dito), tempo da palavra-número, casa, imagem, trechos sem legenda, correções de texto, headline, chamada
   final e trilha.
8. **Gerar e validar.** `python scripts/gerar.py projeto.json`, depois `npx hyperframes check` na pasta da
   composição. Corrija todo erro.
9. **Conferir quadros** com `npx hyperframes snapshot --at <tempos>`: os 3 quadros do primeiro pop, um quadro de
   cada rodada, o instante logo depois de cada palavra-número e a chamada final. Olhe as imagens antes de
   mostrar à pessoa.
10. **Mandar para revisão** antes de renderizar. Render final só depois de aprovação explícita.

## Identidade e adaptação

- Cor dos selos (`cor_numeros`), tratamento do lettering (`lettering`: `contorno` ou `tarja`), largura do
  traçado (`tracado_px`), fontes, headline, chamada final, número de casas e trilha são configuráveis no
  `projeto.json`. As relações que precisam permanecer estão em `references/receitas.md`.
- Todos os textos (números, headline, legenda e chamada final) usam a fonte **Classic** do Instagram, que é a
  San Francisco Bold (`SF-Pro-Display-Bold.otf`). O arquivo não vai no pacote: o gerador procura a fonte no
  computador e copia para `assets/fonts/` do projeto. Se não achar, ele avisa e usa Inter 700; nesse caso diga
  à pessoa que a fonte ficou diferente e peça para instalar a SF Pro (site de fontes da Apple).
- A headline não tem tarja: o gerador mede as duas linhas e encolhe a fonte até o texto caber na zona
  segura. Ao trocar texto ou fonte, confira no quadro se as duas linhas ficaram equilibradas e se a
  legenda mais longa cabe em uma linha.
- Enquadramento diferente: a grade precisa ficar acima da cabeça e o card sobre o peito. Se a cabeça invadir a
  grade, ajuste as posições no CSS do gerador e registre a mudança no `estado.md`.

## Revisão e aprendizado

Registre cada comentário com versão, tempo e o que foi feito. Separe correção local (um corte, uma palavra) de
preferência que vale para os próximos vídeos. Só mude esta skill quando a pessoa pedir; uma correção local não
vira regra do estilo sozinha. Se um comentário não disser claramente o que mudar, pergunte citando o tempo.

Ao devolver uma versão, diga item por item o que mudou e o que não deu para resolver.

## Conferência e limites

Antes de mostrar, confira:

- números, miniaturas, card, legenda, headline e chamada final estão dentro da zona segura (nada acima de
  y=250, nada abaixo de y=1500, nada à direita de x=920 do peito para baixo);
- a headline e a chamada final estão em letra branca com traçado preto, sem forma atrás, e continuam
  legíveis sobre a roupa e o fundo em todos os planos;
- os selos dos números estão brancos, com contorno e número pretos;
- não sobra silêncio: nem quem pergunta nem quem responde fica calado esperando;
- o card some no mesmo quadro em que a imagem aparece na casa, em todas as rodadas;
- nenhuma legenda fica por baixo do card;
- os nomes dos itens e as posições batem com o que foi falado;
- a fala não tem tomada repetida nem frase reiniciada;
- rostos de terceiros estão cobertos nos cards e nas miniaturas.

Você não ouve o áudio. Diga isso à pessoa e peça que ela confira as emendas, o nome dos itens e a música.
