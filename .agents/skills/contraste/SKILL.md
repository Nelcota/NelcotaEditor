---
name: contraste
description: Edita Reels 9:16 de talking head no estilo "Contraste" ("isso ou aquilo" ou quiz de dois botões). Em HyperFrames, usa pergunta fixa no alto, dois botões na altura dos ombros e uma ilustração que entra na primeira palavra, voa para a resposta e faz o botão pulsar. No fim, os botões somem, o plano fecha e entra o cartão da chamada. Fonte Classic do Instagram, título amarelo, botão bom verde e ruim vermelho, fala sem respiros com L-cut, zoom na troca de quem fala, efeitos sonoros por evento, sem trilha e sem legenda. Usa logos ou prints para marcas e desenhos para itens genéricos. Use quando pedirem "contraste", "isso ou aquilo", "quiz de dois botões", "viraliza ou vende", "vídeo de classificar em duas opções", "igual ao de quem é a casa" ou enviarem um bruto em que a pessoa julga vários casos em duas respostas.
---

# Contraste (isso ou aquilo)

Vídeo vertical em que a pessoa julga vários casos entre **duas respostas**. A tela tem três coisas fixas (a pergunta e os dois botões) e uma coisa que muda (a ilustração do caso). Toda a animação serve para uma ideia: o caso "vai" para a resposta certa. Fale com a pessoa em português simples; ela não precisa conhecer nomes de efeitos.

## Começar

Leia, nesta ordem: `references/regras-vigentes.md`, `references/receitas.md` e `references/identidade.md`. O `references/relatorio.md` guarda as medições da referência original; `references/historico.md` explica como as regras chegaram aqui e **não** contém regras ativas. `references/validacao.md` diz o que já foi testado.

Peça só o que faltar: o bruto e, se não der para deduzir da fala, a pergunta do título e o nome das duas respostas. Sem identidade fornecida, use a de `identidade.md`.

Dependências: Python 3, FFmpeg e HyperFrames (`npx hyperframes`, testado na 0.9.70). Se houver uma skill `hyperframes` instalada, carregue-a antes de escrever a composição. Transcrição com tempo por palavra: use a ferramenta que o ambiente tiver.

## Aplicar a um novo vídeo

1. **Transcrever e escolher os takes.** Transcreva o bruto com tempo por palavra. Para cada caso, fique com o último take limpo de "caso + resposta + explicação". Corte repetições, direção de cena e falsos começos. Marque cada trecho com sobra: uns 0,15 s antes da primeira palavra e uns 0,4 s depois da última, conferindo pelos silêncios do áudio e não só pela transcrição (o tempo de fim de palavra da transcrição costuma vir curto). Anote também toda marca, aplicativo ou ferramenta citada pelo nome (REG-11).
2. **Cortar a base, já sem respiros.** Escreva `trechos.json` e rode `python scripts/cortar.py <bruto> <projeto>/assets/base.mp4 trechos.json`. O script tira os respiros de dentro de cada trecho (silêncios acima de 0,25 s) e emenda um trecho no outro em L-cut: o áudio do trecho seguinte entra 0,1 s antes de o anterior acabar, para uma fala terminar e a outra já começar, quase embolando (REG-06c). No `trechos.json`, cada item é um take ou a fala de uma pessoa. Acelerar a fala é opcional e fica a critério de quem está editando: só passe `--velocidade 1.1` se a pessoa pedir. **Não pode comer palavra:** leia o relatório de emendas que o script imprime, transcreva a base de novo e rode `python scripts/conferir_palavras.py <antes> <depois>`; toda diferença tem que ser ouvida (regras em "Não comer palavras", em `references/regras-vigentes.md`). A transcrição não pega fim de palavra comido: resolva toda "ATENÇÃO" do relatório e peça para a pessoa ouvir as emendas. A transcrição nova também dá os tempos da edição.
3. **Criar o projeto.** `python scripts/novo_projeto.py <pasta>` copia o modelo, os efeitos sonoros e as fontes do sistema.
4. **Planejar.** Monte a tabela de casos: primeira palavra do caso, fim da voz da explicação, quem fala em cada pedaço (para o zoom in/zoom out da REG-12), resposta (esquerda, direita ou as duas) e a imagem do caso, escolhida a partir das palavras ditas (REG-10). Para cada coisa dita, decida primeiro: tem logo ou cara oficial (empresa, app, marca, produto, tela de aplicativo)? Então é **imagem real**, não desenho. Desenho em adesivo só para o que é genérico (REG-11 e a tabela em `references/regras-vigentes.md`). Junte os arquivos reais antes de montar; se faltar algum, peça à pessoa. Registre em `_clonador/plano_edicao.md` no projeto.
5. **Editar o `index.html`** conforme `references/receitas.md`: textos do título e dos botões, uma ilustração por caso, o bloco `CONFIGURAÇÃO DO VÍDEO` (casos, planos e final), as durações (`data-duration`) e as tags de áudio.
6. **Conferir.** `npx hyperframes check --json` e quadros com `npx hyperframes snapshot --at <tempos>`: no meio de cada caso, no meio de cada voo, no pulso, na saída dos botões e no cartão. Veja `references/validacao.md`.
7. **Mostrar antes de renderizar.** Abra a prévia (ferramenta de revisão da pessoa, se houver; senão a prévia do HyperFrames) e renderize o final só depois da aprovação: `npx hyperframes render -o renders/<nome>.mp4 -q delivery`.

## Identidade e adaptação

O que é do estilo e não muda: três elementos fixos, uma ilustração por caso, entrada na primeira palavra, voo até o centro do botão, pulso, saída dos botões e cartão no fim. O que troca a cada vídeo: pergunta, nome das respostas, ilustrações, cores e cartão. Ao mudar texto ou fonte, as caixas se ajustam sozinhas (são justas ao texto); confira só se o título cabe em uma linha e se os botões não encostam um no outro. Detalhes em `references/identidade.md`.

## Revisão e aprendizado

Registre cada pedido em `_clonador/plano_edicao.md` do projeto, na seção Revisões: versão, tempo, o que foi pedido, o que foi feito e o alcance (só aquele ponto, todos os elementos iguais, ou preferência do cliente). Uma correção local não vira regra do estilo. Se a pessoa mudar de ideia, mantenha o histórico e marque a regra antiga como substituída. Atualize esta skill só quando ela pedir.

## Conferência e limites

- Os três textos fixos aparecem do primeiro quadro e não têm animação de entrada.
- A ilustração nunca cobre o rosto e sempre some em cima do botão certo.
- O pulso começa quando a voz da explicação termina (tolerância de 0,15 s).
- Não há legenda nem trilha, salvo pedido.
- Cada peça e cada etiqueta da ilustração corresponde a algo dito no caso. Tudo que tem marca (empresa, app, produto, tela de aplicativo) aparece com a imagem verdadeira, no momento em que é falado; nenhuma marca foi desenhada à mão.
- Nenhuma palavra foi cortada nem coberta pela fala seguinte: essa conferência vem antes de apertar os cortes. Depois dela, não sobra respiro dentro dos casos nem entre um take e outro.
- Ao mostrar a prévia, entregue os tempos das emendas e peça para a pessoa ouvir cada uma.
- Com duas pessoas falando, o enquadramento muda (aberto/fechado) a cada troca de quem fala.
- O movimento só foi conferido em quadros parados e os volumes dos efeitos por medição, não por escuta: peça para a pessoa ouvir antes de publicar.
- Os efeitos sonoros em `assets/modelo/assets/sfx` vieram da biblioteca de quem criou a skill: antes de distribuir o pacote para terceiros, confira a licença deles ou troque pelos seus.
- O modelo traz como exemplo os textos e as ilustrações do vídeo "Viraliza ou vende"; troque tudo ao aplicar em outro assunto. Esse exemplo é anterior à regra da imagem real: nele até a caixinha de perguntas do Instagram é desenho, o que hoje seria um print ou ícone verdadeiro.
