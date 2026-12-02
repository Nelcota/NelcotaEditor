# Música por tema

A música é escolhida pelo **assunto e pelo tom do vídeo**, não por gosto nem por ordem da lista. Leia a transcrição inteira antes de decidir. As faixas ficam em `assets/musicas/`, com os dados em `assets/musicas/catalogo.json`; `scripts/musica.py` copia a faixa, calcula o volume e grava a escolha.

## 1. Analisar o tema

Responda a três perguntas com base na transcrição e no jeito de a pessoa falar:

1. **O que o vídeo quer que a pessoa sinta no fim?** Vontade de agir, riso, alerta, admiração, ou só "aprendi uma coisa".
2. **Como a pessoa fala?** Firme e para cima, brincando, séria e baixa, contando um caso.
3. **Qual é a virada do roteiro?** Uma oportunidade, uma piada, um perigo, uma trajetória.

Escreva a conclusão em uma linha no `revisoes.md` do projeto ("clima: motivacional, porque o vídeo mostra uma oportunidade e termina chamando para agir"). Ao mostrar a versão, diga à pessoa qual clima e qual música escolheu e por quê.

## 2. Do tema ao clima

| Clima            | Use quando o vídeo…                                                                                                             | Sinais na fala                                                                                 | Não use quando                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **motivacional** | mostra uma oportunidade, um resultado, uma mudança de mentalidade, um convite para agir; negócios, carreira, vendas, disciplina | "quem souber…", "você já entendeu?", "presta atenção", números de resultado, chamada para ação | o assunto é perda, golpe, denúncia ou piada                             |
| **divertido**    | é piada, ironia, situação do dia a dia, erro bobo, bastidor, reação; a pessoa ri ou exagera de propósito                        | tom de deboche, imitação, "sabe aquele cliente que…", fim com graça                            | o tema é sério (dinheiro perdido, saúde, lei) mesmo que a pessoa sorria |
| **suspense**     | alerta, golpe, erro grave, risco, "ninguém te conta isso", revelação, polêmica, denúncia                                        | "cuidado", "você está perdendo", "o que ninguém fala", pausas dramáticas, voz baixa            | o vídeo termina leve ou vende algo com entusiasmo                       |
| **historia**     | conta uma trajetória ou um caso com começo, meio e fim; virada de vida, fundação de empresa, feito grande                       | datas, "naquela época", "foi aí que", desfecho emocionante                                     | é lista de dicas ou opinião rápida                                      |
| **rapido**       | dica curta e direta, lista, tutorial, "três jeitos de…", sem emoção forte                                                       | frases curtas, enumeração, ritmo de instrução                                                  | o vídeo passa de ~35 s (a faixa é curta)                                |

**Em dúvida entre dois climas:** fique com o do **final** do vídeo, porque é a sensação que a pessoa leva. Em dúvida total, use **motivacional**: é o clima da faixa já aprovada neste estilo e o que menos briga com a fala.

**Vídeo que muda de tom no meio:** uma música só, do clima dominante. Este estilo não troca de trilha nem usa efeito sonoro.

## 3. Faixas do banco

Todas instrumentais. A ordem é a de preferência; o script pega a primeira cujo trecho cheio cobre o vídeo.

| Clima        | Faixa                                         | Trecho cheio            | Para quê                                                          |
| ------------ | --------------------------------------------- | ----------------------- | ----------------------------------------------------------------- |
| motivacional | **Memory Reboot** – VOJ, Narvent              | 194 s (a partir de 8 s) | padrão; energia constante. Aprovada pela pessoa no vídeo validado |
| motivacional | **Snowfall** – oneheart, reidenshi            | 94 s (a partir de 18 s) | fala calma, reflexão, tom de conselho                             |
| divertido    | **Monkeys Spinning Monkeys** – Kevin MacLeod  | 124 s                   | graça leve, cotidiano                                             |
| divertido    | **Sneaky Snitch** – Kevin MacLeod             | 132 s                   | malandragem, "olha o que fizeram"                                 |
| divertido    | **Scheming Weasel (faster)** – Kevin MacLeod  | 86 s                    | correria, confusão                                                |
| suspense     | **Violin** – Toneloom                         | 178 s                   | alerta, risco, revelação                                          |
| historia     | **Can You Hear The Music** – Ludwig Göransson | 78 s (a partir de 24 s) | trajetória, feito grande; cresce ao longo do trecho               |
| rapido       | **Death of a Bluebird** – Rorschach Roy       | 36 s (a partir de 22 s) | dica curta; só para vídeos de até ~35 s                           |

Dentro do clima, escolha pela energia da fala: se a segunda opção combina mais, peça-a pelo nome (`--faixa snowfall`).

Se nenhuma faixa do clima cobre a duração, o script tenta um clima vizinho (suspense → historia; historia e rapido → motivacional) e avisa. Repasse o aviso à pessoa.

## 4. Aplicar

```
python scripts/musica.py --listar
python scripts/musica.py --projeto <pasta> --clima motivacional
python scripts/musica.py --projeto <pasta> --clima motivacional --faixa snowfall
python scripts/gen.py --projeto <pasta>
```

O script deixa a música cerca de 17 LU abaixo da voz, começando no trecho cheio. O `gen.py` aplica fade de 0,3 s na entrada e 1,2 s no fim. Depois do render, meça o arquivo: perto de −15 LUFS, pico abaixo de −1 dBTP.

## 5. Música que a pessoa trouxer

Se ela pedir outra faixa (dela ou de uma trend nova), vale a regra do estilo: **instrumental, sem voz cantada**. Copie para `hf/assets/musica.mp3`, rode `python scripts/volume_musica.py --projeto <pasta>` para achar o início e o volume, e escreva o resultado em `config.json`. Se você não tiver como confirmar que a faixa não tem voz, diga isso e peça para ela ouvir.

## 6. Crédito e uso

- **Kevin MacLeod (as três de "divertido")**: licença Creative Commons CC BY 4.0. O crédito na descrição do vídeo é obrigatório; o script imprime a linha pronta e a grava em `config.json`. Sempre repasse essa linha na entrega.
- **As demais** são faixas comerciais conhecidas de Reels. A skill não dá licença de uso: quem publica responde pelo uso na plataforma. No Instagram, o caminho mais seguro é publicar e escolher a mesma música na biblioteca do aplicativo; avise a pessoa disso quando o vídeo for para anúncio pago, onde música comercial costuma ser barrada.

## 7. O que foi conferido

Duração, volume e trecho cheio de cada faixa foram **medidos**. Que as faixas não têm voz é conhecimento de quem montou a skill sobre cada música, não escuta. Só "Memory Reboot" foi ouvida e aprovada pela pessoa dentro de um vídeo. Ficaram fora do banco, por terem voz ou por não ser possível confirmar que não têm: Money so big, Thank You, 7 Years, Runaway, Paris, Sweet Dreams (slowed) e Karen 3.
