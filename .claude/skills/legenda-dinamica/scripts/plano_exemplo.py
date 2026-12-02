# Plano de texto — copie para <projeto>/plano.py e reescreva com as palavras do seu vídeo.
# Índices = números da lista que o cortar.py imprime. Regras em references/regras-vigentes.md;
# formato explicado em references/receitas.md ("Como escrever o plano.py").
#
# B(posição, modo, índice, linha, linha, ...)   bloco de destaque: posição 'alto' | 'baixo'; modo 'fade' | 'seco'
# R(índice, ('texto', n), ...)                  legenda corrida: cada par é um trecho de 1 a 3 palavras
# r('texto', n) palavra(s) regular(es); b('texto', n) palavra-chave em negrito; n = quantas palavras faladas cobre
PLANO = [
 B('alto', 'fade', 0, [r('Tem gente', 2)], [r('vendendo até', 2)], [b('papel higiênico', 2)], [r('em live', 2), r('do TikTok,', 2)]),
 R(10, ('e você ainda', 3), ('acha que', 2)),
 B('baixo', 'seco', 15, [r('TikTok'), r('é só', 2)], [b('dancinha?')]),
 R(19, ('Cara,', 1), ('olha o que', 3), ('está acontecendo:', 2)),
 B('alto', 'fade', 25, [r('a'), b('Neve,')], [r('aquela marca', 2)], [r('de papel', 2), r('higiênico,')]),
 B('baixo', 'fade', 32, [r('entrou'), r('no')], [b('TikTok Shop.', 2)]),
 # ... continue até a última palavra falada
]
