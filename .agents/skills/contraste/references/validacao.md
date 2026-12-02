# Validação

## Exemplo executado

- Vídeo "Viraliza ou vende": 1080×1920, 30 fps, 52,93 s, 4 casos + chamada final. Montado em HyperFrames 0.9.70 (GSAP 3.15.0), Python 3.13 e FFmpeg no Windows 11.
- **Aprovação humana:** a pessoa aprovou no revisor e pediu o render duas vezes; o segundo arquivo final (versão v8 das regras) é o exemplo aprovado. O arquivo de vídeo não está neste pacote.
- O `assets/modelo/index.html` deste pacote é a composição desse exemplo, com os tempos reorganizados no bloco de configuração.

## O que foi conferido tecnicamente

| Item                | Como                                                                               | Resultado                                                                                                                 |
| ------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Composição          | `npx hyperframes check` no projeto e num projeto novo criado por `novo_projeto.py` | 0 erros. Avisos esperados: elementos fora da zona segura de apps, texto pequeno nas etiquetas, estrutura em arquivo único |
| Posição e aparência | Quadros parados em 3 s, 9,4 s, 13,99 s, 25,5 s, 39,55 s, 40,05 s e 47 s            | Tarja, botões, ilustração, voo em andamento, pulso, saída dos botões e cartão no lugar                                    |
| Arquivo final       | Formato, duração, volume médio e 8 quadros extraídos do MP4                        | 1080×1920, 30 fps, 52,93 s; fala com média −21 dB e pico −1 dB                                                            |
| Modelo reutilizável | Projeto de teste criado pelo script com a mesma base cortada                       | Quadros iguais aos do projeto original                                                                                    |

## Mudanças de 25/11/2026

| Item                                                                                 | Como                                                                                                              | Resultado                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Corte de respiros (`cortar.py`)                                                      | Rodado no bruto do "Viraliza ou vende" com os mesmos 7 trechos                                                    | 7 trechos viraram 13 pedaços; 1,17 s de respiro tirados; sobraram só dois silêncios de ~0,35 s, nas pontas escolhidas à mão                                                                               |
| `--velocidade 1.1` (opcional)                                                        | Mesmo teste, numa versão anterior do script                                                                       | Base de 47,07 s, 30 fps constantes                                                                                                                                                                        |
| Pontas coladas + L-cut e J-cut (`--sobrepor 0.1`, `--emenda l` e `j`)                | Mesmo bruto, mesmos 7 trechos                                                                                     | 13 pedaços; 2,87 s tirados; base de 50,07 s (era 52,93 s); vídeo e áudio com a mesma duração; pico de −0,5 dB, sem estouro na soma das vozes; mapa com `imagem_ini` 0,1 s depois do `ed_ini` só no J-cut  |
| Zoom in/zoom out (REC-07b)                                                           | Projeto de teste criado pelo script, com 3 trocas de plano (1,00 e 1,12) e quadros em 1,5 s, 3 s, 10,5 s e 12,5 s | Verificação sem erros; o vídeo amplia e volta no tempo certo; tarja, botões e ilustração não mudam de tamanho. Testado com tempos inventados num vídeo de uma pessoa só, não num vídeo real de duas vozes |
| Imagem real para o que tem marca (REG-11, REC-02b) e contexto da ilustração (REG-10) | —                                                                                                                 | **Não executados.** São regras e receita escritas a partir do pedido; nenhum vídeo com logo ou print real foi montado nesta skill                                                                         |

O exemplo aprovado ("Viraliza ou vende") foi feito **antes** dessas mudanças: ele tem respiros, plano parado e não tem logos.

### Palavra cortada no primeiro teste e correção

- No primeiro teste do L-cut, quem pediu ouviu o "desse" cortado perto de 23 s. Medição no bruto: a palavra termina em 139,12 s com o fim entre −35 e −45 dB; o script antigo cortou em 139,13 s e pôs 0,1 s da fala seguinte por cima.
- Script corrigido, mesmo bruto e mesmos trechos: o trecho agora vai até 139,20 s (o fim marcado à mão, o mesmo do vídeo aprovado); a sobreposição fica só no silêncio; base de 51,17 s; relatório apontou 3 emendas com ponta marcada sem silêncio, que viraram corte reto ou sobreposição menor.
- Conferência palavra por palavra contra a transcrição do corte original: nenhuma palavra sumiu. Três diferenças de transcrição ("de funil"/"difunil", "desse"/"deles", "mandem"/"mande"), que a transcrição sozinha não resolve.
- Quem pediu ouviu esse teste e a palavra **continuava cortada**: a conferência por transcrição tinha passado mesmo assim.
- Segunda correção (cauda da palavra): medição mostrou som até 139,35 s. Com os trechos marcados com sobra, o trecho agora vai até 139,43 s; base de 52,47 s; 6 emendas com 0,07 s de sobreposição cada, todas dentro do silêncio; relatório sem "ATENÇÃO". Com a cauda protegida, menos respiros são cortados (9 pedaços em vez de 13).
- **Ouvido e aprovado:** quem pediu ouviu o terceiro teste e disse que ficou bom. Vale para esse vídeo e essa palavra; outras vozes e ambientes não foram testados.

## O que NÃO foi conferido

- **Movimento em tempo real:** as curvas foram implementadas a partir das medições da referência, mas só inspecionadas em quadros parados.
- **Som:** os volumes dos efeitos foram definidos por medição de pico, sem escuta. Peça para a pessoa ouvir.
- **Escuta dos cortes:** os testes mediram duração, silêncios e pico; ninguém ouviu se alguma emenda ficou brusca, se a sobreposição de 0,1 s soa como "quase embolando" ou se o tom se manteve com a aceleração.
- **Outro bruto:** o estilo só foi aplicado a um vídeo. Não há teste com outro assunto, outro enquadramento, mais de 4 casos ou apresentador em pé.
- **Fonte da referência:** Caprasimo é a mais próxima encontrada, não confirmada.
- **Rotação no voo e escala inicial da entrada:** estimadas.
- **Outros sistemas:** a busca de fontes do `novo_projeto.py` em macOS e Linux não foi executada.

## Roteiro de conferência para um vídeo novo

1. `npx hyperframes check --json`: zero erros.
2. Quadro no meio de cada caso: ilustração inteira, fora do rosto, sem encostar nos botões.
3. Quadro no meio de cada voo (`voo + 0,3`): ilustração menor, a caminho do botão certo.
4. Quadro no pulso (`voo + 0,7`): botão certo maior que o outro; ilustração já sumiu.
5. Quadro logo antes do corte final: os dois botões meio transparentes.
6. Quadro com o cartão: queixo acima do cartão, cabelo abaixo da tarja.
7. Relatório de emendas do `cortar.py` sem "ATENÇÃO" (ou com cada uma resolvida alargando o trecho).
8. `conferir_palavras.py` entre a transcrição dos trechos e a da base cortada: nenhuma palavra sumiu; cada diferença ouvida.
9. Lista de tempos das emendas entregue para a pessoa ouvir.
