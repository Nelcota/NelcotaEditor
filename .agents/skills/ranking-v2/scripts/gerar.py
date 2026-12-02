# Ranking V2 (numeros brancos, lettering branco com tracado preto, sem tarja)
# Ranking - gera a composicao HyperFrames (index.html) a partir de um projeto.json.
# Uso:  python gerar.py caminho/do/projeto.json
# Os caminhos dentro do projeto.json sao relativos a pasta onde ele esta.
# Layout dentro da zona segura do Instagram (26/11/2026): nada acima de y=250, nada abaixo de
# y=1500 e, do peito para baixo, nada a direita de x=920 (coluna de curtir/comentar/enviar).
# A tarja da headline abraca o texto; a fonte encolhe sozinha para a tarja caber.
# Fonte de todos os textos: "Classic" do Instagram = San Francisco Bold (SF-Pro-Display-Bold.otf).
# O arquivo nao vai no pacote: o script procura no computador e copia para assets/fonts do projeto;
# se nao achar, avisa e usa Inter 700, que ja vem no HyperFrames.
# Estado: conferido em quadros com o projeto de 5 casas. A grade de 6 a 10 casas (2 linhas)
# ainda nao foi renderizada em um video.
import html
import json
import os
import sys

if len(sys.argv) != 2:
    raise SystemExit('uso: python gerar.py projeto.json')
CFG_PATH = os.path.abspath(sys.argv[1])
BASE = os.path.dirname(CFG_PATH)
C = json.load(open(CFG_PATH, encoding='utf-8'))


def caminho(p):
    return p if os.path.isabs(p) else os.path.join(BASE, p)


W = json.load(open(caminho(C['palavras']), encoding='utf-8'))   # [[inicio, fim, "palavra"], ...]
DUR = C['duracao']
FIM_GRADE = C.get('fim_grade') or DUR       # grade e headline somem quando comeca a chamada final
N = C.get('casas', len(C['rodadas']))
ROD = [(r['card_entra'], r['numero'], r['casa'], r['imagem'], r.get('rotulo', '')) for r in C['rodadas']]
FORA = [tuple(x) for x in C.get('sem_legenda', [])]              # voz de quem pergunta (nome dos itens)
FIX = C.get('trocas_palavra', {})
FONTES = C.get('fontes', {})
AMARELO = C.get('amarelo', '#fefe04')            # so e usado se lettering = "tarja"
COR_SELO = C.get('cor_numeros', '#ffffff')       # V2: selos brancos
LETTERING = C.get('lettering', 'contorno')       # V2: 'contorno' = letra branca com tracado preto, sem tarja
TRACO = C.get('tracado_px', 10)                  # largura total do tracado; metade fica para fora da letra
MAXC = C.get('legenda_max_caracteres', 22)

# --- zona segura (1080x1920) ---
TOPO_SEGURO = 250        # acima disso: barra do Reels
BASE_SEGURA = 1500       # abaixo disso: nome do perfil, legenda do post, audio
ESQ_SEGURA, DIR_SEGURA = 160, 920   # faixa util na parte de baixo (icones a direita)
LARG_UTIL = DIR_SEGURA - ESQ_SEGURA  # 760


def largura_texto(texto, fonte_rel, px):
    """Largura em px do texto na fonte dada. Usa Pillow; sem ele, estima pela contagem de letras."""
    try:
        from PIL import ImageFont
        f = ImageFont.truetype(os.path.join(os.path.dirname(caminho(C.get('saida', 'hf/index.html'))), fonte_rel), px)
        return f.getlength(texto)
    except Exception:
        return len(texto) * px * 0.64


def ajustar_fonte(linhas, fonte_rel, px_max, larg_max, px_min=30):
    px = px_max
    while px > px_min and max(largura_texto(l, fonte_rel, px) for l in linhas) > larg_max:
        px -= 1
    return px


ws = [[s, e, FIX.get(t.strip(), t.strip())] for s, e, t in W
      if not any(a <= s < b for a, b in FORA)]


def rep(a, b):
    """Troca uma sequencia de palavras por outra do mesmo tamanho. Use '_' para apagar uma palavra."""
    A = a.split(); B = b.split()
    if len(A) != len(B):
        raise SystemExit(f'trocas_frase precisa ter o mesmo numero de palavras (use _ para apagar): {a!r} -> {b!r}')
    for i in range(len(ws) - len(A) + 1):
        if [w[2] for w in ws[i:i + len(A)]] == A:
            for k, x in enumerate(B):
                ws[i + k][2] = x
            return
    raise SystemExit('trocas_frase: nao achei na transcricao: ' + a)


for a, b in C.get('trocas_frase', []):
    rep(a, b)

CTA = C.get('cta')
CTA_T = None
if CTA:
    if 'tempo' in CTA:
        CTA_T = CTA['tempo']
    else:
        try:
            CTA_T = round(next(w[0] for w in ws if w[2].startswith(CTA['palavra_gatilho'])), 3)
        except StopIteration:
            raise SystemExit('cta.palavra_gatilho nao aparece na transcricao: ' + CTA['palavra_gatilho'])
ws = [w for w in ws if w[2] != '_']

# --- legendas: blocos curtos, 1 linha, troca seca ---
G = []; g = []
for i, w in enumerate(ws):
    g.append(w)
    nxt = ws[i + 1] if i + 1 < len(ws) else None
    chars = sum(len(x[2]) for x in g) + len(g) - 1
    fim = w[2][-1]
    if (nxt is None or fim in '.?!' or (fim in ',”' and len(g) >= 2) or len(g) >= 4
            or chars + 1 + len(nxt[2]) > MAXC or nxt[0] - w[1] > 0.5):
        G.append(g); g = []

caps = []
for i, g in enumerate(G):
    s = g[0][0]
    prox = G[i + 1][0][0] if i + 1 < len(G) else None
    e = prox if prox is not None and prox - g[-1][1] < 0.6 else g[-1][1] + 0.25
    for ci, *_ in ROD:                      # nao atravessar a entrada de um card
        if s < ci < e:
            e = ci
    s = round(round(s * 30) / 30, 3); e = round(round(e * 30) / 30, 3)
    topo = any(a <= s < b - 0.05 for a, b, *_ in ROD)   # fala com o card na tela: legenda sobe
    caps.append((s, e, ' '.join(x[2] for x in g), topo))

# legenda curta demais (tempo de palavra impreciso): garante 0,4 s, tirando da seguinte
for i in range(len(caps) - 1):
    s0, e0, t0, tp0 = caps[i]
    s1, e1, t1, tp1 = caps[i + 1]
    if e0 - s0 < 0.35 and abs(s1 - e0) < 0.05 and e1 - (s0 + 0.4) > 0.4:
        caps[i] = (s0, round(s0 + 0.4, 3), t0, tp0)
        caps[i + 1] = (round(s0 + 0.4, 3), e1, t1, tp1)
caps = [(s, min(e, DUR), t, tp) for s, e, t, tp in caps]

# --- grade ---
if N <= 5:
    # variante aprovada: 1 linha, miniatura 124 px
    x0 = 540 - 172 * (N - 1) / 2
    POS = {n: (int(x0 + 172 * (n - 1)), 270, 357) for n in range(1, N + 1)}   # x centro, y selo, y miniatura
    CASA = 124; RAIO_CASA = 22
else:
    # referencia: 2 linhas de 5, miniatura 80 px (nao renderizado em video ainda)
    XS = [158 + 36, 332 + 36, 504 + 36, 676 + 36, 834 + 36]
    POS = {n: (XS[(n - 1) % 5], 270 if n <= 5 else 462, 358 if n <= 5 else 551) for n in range(1, N + 1)}
    CASA = 80; RAIO_CASA = 16

CLASSIC = 'assets/fonts/SF-Pro-Display-Bold.otf'
F_TIT = FONTES.get('titulo', CLASSIC)
F_LEG = FONTES.get('legenda', F_TIT)
PASTA_HF = os.path.dirname(caminho(C.get('saida', 'hf/index.html')))


def garantir_fonte(rel):
    """Devolve True se o arquivo da fonte esta no projeto; tenta copiar do computador se faltar."""
    destino = os.path.join(PASTA_HF, rel)
    if os.path.exists(destino):
        return True
    nome = os.path.basename(rel)
    pastas = [os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Microsoft', 'Windows', 'Fonts'),
              os.path.join(os.environ.get('WINDIR', r'C:\Windows'), 'Fonts'),
              os.path.expanduser('~/Library/Fonts'), '/Library/Fonts', '/System/Library/Fonts',
              os.path.expanduser('~/.fonts'), '/usr/share/fonts']
    for pasta in pastas:
        origem = os.path.join(pasta, nome)
        if os.path.exists(origem):
            import shutil
            os.makedirs(os.path.dirname(destino), exist_ok=True)
            shutil.copyfile(origem, destino)
            print('fonte copiada do computador:', nome)
            return True
    print(f'AVISO: nao achei a fonte {nome}. Usando Inter 700 no lugar. Instale a fonte ou ponha o arquivo em {rel}.')
    return False


tem_tit, tem_leg = garantir_fonte(F_TIT), garantir_fonte(F_LEG)
faces = ''
if tem_tit:
    faces += '@font-face{font-family:"Titulo";font-weight:700;src:url("%s");}\n' % F_TIT
if tem_leg:
    faces += '@font-face{font-family:"Legenda";font-weight:700;src:url("%s");}\n' % F_LEG
FAM_TIT = ('"Titulo",' if tem_tit else '') + '"Inter",sans-serif'
FAM_LEG = ('"Legenda",' if tem_leg else '') + '"Inter",sans-serif'
# legenda: a mais longa precisa caber na faixa util (x de 160 a 920)
leg_px = ajustar_fonte([c[2] for c in caps], F_LEG, 64, LARG_UTIL, px_min=46)
# headline: tarja do tamanho do texto, encostada no limite de baixo da zona segura
if LETTERING == 'tarja':
    HL_PH, HL_PV, HL_MAX = 30, 22, 56
    HL_CSS = 'background:var(--amarelo);border-radius:12px;color:var(--tinta);'
    CTA_CSS = 'color:var(--amarelo);text-shadow:0 4px 14px rgba(0,0,0,.6)'
else:
    # letra branca, tracado preto por fora, nenhum shape atras
    HL_PH, HL_PV, HL_MAX = TRACO, TRACO // 2, 62
    CONTORNO = f'color:#fff;-webkit-text-stroke:{TRACO}px #000;paint-order:stroke fill;'
    HL_CSS = CONTORNO
    CTA_CSS = CONTORNO.rstrip(';')
hl_px = ajustar_fonte(C['headline'], F_TIT, HL_MAX, LARG_UTIL - 2 * HL_PH)
hl_lh = round(hl_px * 1.26)
hl_alt = hl_lh * len(C['headline']) + 2 * HL_PV
hl_top = BASE_SEGURA - hl_alt
card_top = hl_top - 30 - 218           # card logo acima da headline
leg_top = card_top + 109 - 40          # legenda na altura do centro do card
# chamada final, tambem dentro da zona segura
cta_px, cta_p = 104, 40
if CTA:
    cta_px = ajustar_fonte([CTA['grande']], F_TIT, 104, LARG_UTIL)
    cta_p = ajustar_fonte([CTA.get('pequeno', '') or ' '], F_LEG, 40, LARG_UTIL)
cta_lh, cta_plh = round(cta_px * 1.15), round(cta_p * 1.35)
LAY = dict(traco_p=(0 if LETTERING == 'tarja' else max(4, TRACO * 6 // 10)), cor_selo=COR_SELO, hl_css=HL_CSS, cta_css=CTA_CSS, faces=faces.rstrip(), fam_tit=FAM_TIT, fam_leg=FAM_LEG, leg_px=leg_px, hl_px=hl_px, hl_lh=hl_lh, hl_alt=hl_alt, hl_top=hl_top, hl_ph=HL_PH, hl_pv=HL_PV,
           card_top=card_top, leg_top=leg_top, leg_topo=card_top - 104,
           cta_px=cta_px, cta_lh=cta_lh, cta_p=cta_p, cta_plh=cta_plh,
           cta_top=BASE_SEGURA - cta_lh - cta_plh)

o = []
o.append('''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=1080, height=1920"/>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
%(faces)s
:root{--amarelo:%(amarelo)s;--tinta:#0a0a0a;}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#000}
#root{position:relative;width:1080px;height:1920px;overflow:hidden}
#fala{position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover;z-index:1}
.selo{position:absolute;top:270px;width:73px;height:73px;margin-left:-36.5px;background:%(cor_selo)s;border:4px solid var(--tinta);border-radius:14px;font:700 44px/65px %(fam_tit)s;color:var(--tinta);text-align:center;z-index:3}
.casa{position:absolute;top:357px;width:%(casa)spx;height:%(casa)spx;margin-left:-%(meia)spx;border-radius:%(raio)spx;object-fit:cover;z-index:3}
.card{position:absolute;left:431px;top:%(card_top)spx;width:218px;height:218px;z-index:5}
.card img{width:218px;height:218px;border-radius:40px;object-fit:cover;display:block}
.leg{position:absolute;left:0;width:1080px;top:%(leg_top)spx;height:80px;text-align:center;font:700 %(leg_px)spx/80px %(fam_leg)s;color:#fff;text-shadow:0 3px 10px rgba(0,0,0,.75),0 0 3px rgba(0,0,0,.6);white-space:nowrap;z-index:6}
.leg.topo{top:%(leg_topo)spx}
#headline{position:absolute;left:0;top:%(hl_top)spx;width:1080px;height:%(hl_alt)spx;display:flex;align-items:flex-end;justify-content:center;z-index:4}
#headline .tarja{display:inline-block;%(hl_css)spadding:%(hl_pv)spx %(hl_ph)spx;text-align:center;white-space:nowrap;font:700 %(hl_px)spx/%(hl_lh)spx %(fam_tit)s}
#cta{position:absolute;left:0;top:%(cta_top)spx;width:1080px;text-align:center;z-index:4;%(cta_css)s}
#cta .g{font:700 %(cta_px)spx/%(cta_lh)spx %(fam_tit)s;white-space:nowrap}
#cta .p{font:700 %(cta_p)spx/%(cta_plh)spx %(fam_leg)s;white-space:nowrap;-webkit-text-stroke-width:%(traco_p)spx}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="%(dur)s" data-width="1080" data-height="1920" data-fps="30">
  <video id="fala" class="clip" data-start="0" data-duration="%(dur)s" data-track-index="0" src="%(video)s" playsinline data-has-audio="true"></video>
''' % dict(**LAY,
           amarelo=AMARELO, casa=CASA, meia=CASA // 2, raio=RAIO_CASA, dur=DUR,
           video=C.get('video', 'assets/montagem.mp4')))

T = C.get('trilha')
if T:
    o.append(f'  <audio id="trilha" class="clip" data-start="0" data-duration="{DUR}" data-track-index="6" src="{T["arquivo"]}" data-volume="{T.get("volume", 0.14)}" data-fade-in="0.3" data-fade-out="1.2"></audio>')

umalinha = N <= 5
o.append('  <!-- REC-01 grade fixa (1 linha de 5: o ranking tem 5 itens) -->' if N == 5 else '  <!-- REC-01 grade fixa -->')
for n in range(1, N + 1):
    x, ys, ym = POS[n]
    estilo = f'left:{x}px' if umalinha else f'left:{x}px;top:{ys}px'
    o.append(f'  <div id="selo{n}" class="clip selo" data-start="0" data-duration="{FIM_GRADE}" data-track-index="1" data-track-kind="graphics" style="{estilo}">{n}</div>')
o.append('  <!-- REC-03 exemplo cai na casa no quadro da palavra-numero -->')
for ci, t, casa, arq, rot in ROD:
    x, ys, ym = POS[casa]
    estilo = f'left:{x}px' if umalinha else f'left:{x}px;top:{ym}px'
    o.append(f'  <img id="casa{casa}" class="clip casa" data-start="{t:.3f}" data-duration="{FIM_GRADE - t:.3f}" data-track-index="2" data-track-kind="graphics" style="{estilo}" src="{arq}" alt="{html.escape(rot)}"/>')
o.append('  <!-- REC-02 card: pop 67-83-100% em 3 quadros, sai em corte seco -->')
for k, (ci, t, casa, arq, rot) in enumerate(ROD, 1):
    o.append(f'  <div id="card{k}" class="clip card" data-start="{ci:.3f}" data-duration="{t - ci:.3f}" data-track-index="3" data-track-kind="graphics"><img id="card{k}i" src="{arq}" alt="{html.escape(rot)}"/></div>')
o.append('  <!-- REC-05 headline fixa / REC-06 CTA -->')
o.append(f'  <div id="headline" class="clip" data-start="0" data-duration="{FIM_GRADE}" data-track-index="4" data-track-kind="graphics"><span class="tarja">{"<br/>".join(html.escape(l) for l in C["headline"])}</span></div>')
if CTA:
    o.append(f'  <div id="cta" class="clip" data-start="{CTA_T}" data-duration="{DUR - CTA_T:.3f}" data-track-index="4" data-track-kind="graphics"><div class="g">{html.escape(CTA["grande"])}</div><div class="p">{html.escape(CTA.get("pequeno", ""))}</div></div>')
o.append('  <!-- REC-04 legenda discreta, troca seca -->')
for i, (s, e, t, topo) in enumerate(caps):
    o.append(f'  <div id="l{i:03d}" class="clip leg{" topo" if topo else ""}" data-start="{s}" data-duration="{round(e - s, 3)}" data-track-index="5" data-track-kind="captions">{html.escape(t)}</div>')
o.append('</div>\n<script>\n  const tl = gsap.timeline({ paused: true });')
for k, (ci, *_) in enumerate(ROD, 1):
    o.append(f'  tl.fromTo("#card{k}i", {{ scale: 0.667 }}, {{ scale: 1, duration: {2 / 30:.4f}, ease: "none" }}, {ci:.3f});')
o.append('  window.__timelines = window.__timelines || {};\n  window.__timelines["main"] = tl;\n  tl.seek(0);\n</script>\n</body>\n</html>')

saida = caminho(C.get('saida', 'hf/index.html'))
open(saida, 'w', encoding='utf-8').write('\n'.join(o))
lista = os.path.join(os.path.dirname(saida), 'legendas.txt')
open(lista, 'w', encoding='utf-8').write(
    '\n'.join(f'{s:6.2f}-{e:6.2f} {"T" if tp else " "} {t}' for s, e, t, tp in caps))
print(len(caps), 'legendas; mais longa:', max(len(c[2]) for c in caps), 'caracteres')
print(f'legenda {leg_px}px; headline {hl_px}px, tarja y={hl_top}-{BASE_SEGURA}; card y={card_top}-{card_top + 218}; legenda y={leg_top}-{leg_top + 80}')
