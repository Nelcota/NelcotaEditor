# Regras vigentes

Tudo aqui vale hoje. Origem de cada regra: **[ref]** observada na referência · **[dono]** pedida pelo dono do estilo na revisão (19 a 21/11/2026) · **[exec]** decisão de execução aprovada no vídeo final.

## Como o estilo decide

| Situação na fala                                           | Recurso                                                                                                                                      | Enquadramento                          |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Gancho / anúncio do assunto                                | Título em três fontes: manuscrita pequena + serifada grande no peito; depois troca para sans caindo do topo + número/valor em serifada verde | Aberto com aproximação lenta (só aqui) |
| Ela cita exemplos, "olha esses vídeos", "minha biblioteca" | Cartões atrás da cabeça (2 lado a lado, 1 centrado ou grade de 8) + legenda pequena                                                          | Aberto (bruto inteiro)                 |
| Frase de explicação ou fecho de ideia, sem exemplo na tela | Palavras grandes no topo, palavra a palavra, fechando em linha serifada verde                                                                | Texto (108%) ou médio (118%)           |
| Aparte curto, opinião, frase direta para a câmera          | Close + palavras transparentes no peito cobrindo a fala inteira                                                                              | Close (136%)                           |
| Ela cita o que "os outros/o mercado" falam                 | Trecho em preto e branco + voz de telefone + frase escrita em linhas manuscritas                                                             | Texto                                  |
| Etapas, passos ou itens de lista                           | Lista manuscrita verde que é preenchida quando cada item é dito                                                                              | Texto                                  |
| Palavra do CTA ("eu quero", "molde")                       | Serifada verde grande **na altura do peito, na frente**, com anotação manuscrita em cima e embaixo, e ding                                   | Texto                                  |
| Última ideia forte antes do fecho                          | Serifada verde grande na frente, com ding                                                                                                    | Médio                                  |

- **Um sistema de texto por vez [ref]:** legenda pequena só existe com cartão na tela; nunca cartão junto com palavra grande. Exceção: a lista manuscrita convive com as palavras grandes.
- **Troca de enquadramento a cada trecho [ref]:** sempre por corte seco, no mesmo quadro da emenda da fala. Cartões → aberto. Aparte → close.
- **Verde marca um elemento por bloco [ref]:** o número ou a palavra serifada, nunca os dois.
- **Mistura de fontes [ref]:** a palavra que carrega o sentido vai na serifada; conector ou número na sans; manuscrita só como anotação.
- **Inserts são exemplos literais [ref]:** vídeos reais do assunto citado (os formatos da própria pessoa, fornecidos por ela). Sem banco de imagens, sem metáfora. Se não há material para um trecho, não invente insert: use texto.

## Letterings

- **Área segura do topo [dono]:** nenhum lettering acima de 168 px. Palavra grande em 172 px; anotações manuscritas do topo a partir de 175 px. Cartões (imagem) podem encostar no topo.
- **Texto do topo não pode ficar escondido atrás da cabeça [dono/exec]:** mantenha as linhas do topo pequenas (sans 108 px, serifada de fecho 108 a 130 px em 232 px) e use os enquadramentos de texto (origem no topo), que empurram a cabeça para baixo. Se a pessoa se inclina e cobre, encurte a permanência, mude a palavra para o lado livre ou leve o lettering para o peito, na frente. Palavra-chave de CTA vai sempre para o peito.
- **Palavras transparentes dos closes [dono]:** sempre na **mesma linha e no mesmo tamanho** (1150 px, 148 px, branco 36%); não descem, não empilham. Cobrem a **fala inteira** do close, não só palavras-chave, em grupos de até 13 letras, trocando seco no início de cada grupo.
- **Manuscrita digitada tem de terminar de aparecer [dono]:** duração da digitação + 0,4 s de leitura ≤ tempo na tela. Se não couber, digite mais rápido (40 a 45 letras/s) ou encurte o texto. Texto que some pela metade é lido como "cortado".
- **Lettering importante ganha tamanho e som [dono]:** a frase de impacto do trecho ("no mesmo vídeo") não pode ser anotação pequena: serifada verde grande + ding.
- **Palavras grandes [ref]:** 1 a 2 palavras por vez, trocando seco na fala; palavra de peso em branco 100%, de passagem em 50%. A última fica e a linha serifada verde fecha a frase. Saída em fade de 8 quadros.
- **Lista [exec]:** fica acima de 1330 px (abaixo disso o app cobre): linhas em 1150, 1230 e 1310 px.

## Inserts e gestos

- **Insert entra no gesto [dono]:** quando ela aponta, olha para cima ou diz "esses aqui", o cartão/grade já tem de estar entrando nesse quadro. Olhe os quadros do bruto para achar o gesto; não confie só no tempo da palavra.
- **Prova cresce [ref]:** 2 cartões, depois 1 com fala longa, depois a grade de 8.

## Corte e emendas

- **Emenda exata por quadro [exec, crítico]:** use sempre `scripts/cortar.py` e exija `OK` na contagem de quadros. Corte com quadros a mais atrasa o vídeo em relação ao plano, e zoom, textos e sons passam a disparar antes de a palavra acabar: a pessoa ouve a fala "cortada" mesmo com o áudio inteiro.
- **Fala sem respiros, takes quase embolando [dono, 26/11/2026]:** mesma regra de corte da skill Contraste. Pontas coladas na voz (0,05 s antes, 0,06 s depois de o som da última palavra morrer de verdade), pausas internas acima de 0,25 s cortadas, e emenda entre takes em L-cut: o áudio do take seguinte entra até 0,1 s antes de o anterior acabar, **só por cima de silêncio**; a imagem troca quando a voz nova começa. Nenhuma palavra pode ser cortada nem coberta: compare a transcrição antes e depois e peça para a pessoa ouvir as emendas.
- **Fim de take com estalo ou parado:** marque o fim do trecho antes do estalo; sobra longa deixa a pessoa parada olhando.
- **Só voz original:** não estique, não reforce nem remende sílaba. Se a tomada termina mal, procure outra tomada ou avise.

## Som

- **Trilha pop e leve [dono]:** a pessoa pediu "mais pop, mais engraçadinha". "Monkeys Spinning Monkeys" (cartoon) foi **rejeitada**; "Death of a Bluebird" (Rorschach Roy) foi a usada no final aprovado. Não escolha sem ouvir: ofereça 3 a 5 amostras de 25 s com a voz por cima e deixe a pessoa escolher. Trilha ~16 dB abaixo da voz, com fade de 1,5 s no fim.
- **Efeito sonoro só em lettering de destaque [cliente final, 26/11/2026]:** a cliente achou "ruim de assistir" o som em toda palavra. Fazem som: lettering **verde** (whoosh se entra com movimento, pop se entra seco), os destaques com `som="ding"` (valor, CTA, frase de impacto), cartões de vídeo (whoosh), **um** whoosh para cada faixa ou grade de capas (`som_em`) e o teclado da escrita à mão. Palavras grandes brancas, palavras transparentes dos closes e legendas entram **mudas**. No vídeo aprovado isso baixou de 118 para 36 sons em 77 s. Se ainda parecer muito, o próximo a sair é o teclado.

## Recorte da pessoa

- **Só onde precisa [dono]:** recorte apenas as faixas com algo atrás dela (`recorte(a, b)` no plano). Closes e trechos só com texto na frente ficam sem recorte.

## Entrega

- Mostrar antes de renderizar; render final só com "pode renderizar".
- Avisar tamanho do arquivo quando passar de 30 MB (não vai por WhatsApp) e oferecer cópia leve.
- Guardar o final anterior antes de renderizar por cima.
