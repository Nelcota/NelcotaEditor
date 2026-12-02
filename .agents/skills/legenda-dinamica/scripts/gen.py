# Gera a composição HyperFrames do estilo "legenda dinâmica".
#   python gen.py --projeto <pasta>
# Lê config.json, plano.py e bruto/mapa_tempos.json; grava hf/index.html (vídeo, saltos de enquadramento, trilha),
# hf/compositions/legendas.html (legenda corrida e blocos de destaque) e plano_resolvido.json (tempos de cada evento).
# Receitas REC-02 a REC-05 em references/receitas.md.
import argparse, html, json, os, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ap = argparse.ArgumentParser(); ap.add_argument("--projeto", required=True)
P = os.path.abspath(ap.parse_args().projeto)
cfg = json.load(open(os.path.join(P, "config.json"), encoding="utf-8"))
M = json.load(open(os.path.join(P, "bruto", "mapa_tempos.json"), encoding="utf-8"))
W = M['words']; DUR = M['dur']; FPS = M.get('fps', 30); FH = M.get('faixa_h', 608)
fr = lambda t: round(t * FPS) / FPS

# ---- plano de texto: R = legenda corrida (REC-03); B = bloco de destaque (REC-04a 'fade' / REC-04b 'seco')
def R(a, *ch): return ('R', a, ch)
def B(pos, modo, a, *linhas): return ('B', a, pos, modo, linhas)
b = lambda s, n=1: (s, n, True)     # palavra-chave em negrito
r = lambda s, n=1: (s, n, False)
ns = {'R': R, 'B': B, 'b': b, 'r': r}
exec(open(os.path.join(P, 'plano.py'), encoding='utf-8').read(), ns)
PLANO = ns['PLANO']

def falha(msg): sys.exit("plano.py: " + msg)

# ---- resolve tempos (toda entrada é palavra por palavra)
ev = []; prox = 0; inicios = []
for it in PLANO:
    if it[1] != prox:
        falha("o item que começa no índice %d deveria começar no %d (palavra '%s'). O plano tem de cobrir todas as palavras, na ordem." % (it[1], prox, W[min(prox, len(W) - 1)]['w']))
    inicios.append(it[1])
    if it[0] == 'R':
        i = it[1]
        for txt, n in it[2]:
            ws = txt.split(' ')
            if len(ws) != n: falha("'%s' tem %d palavras, mas foi marcado com %d." % (txt, len(ws), n))
            if i + n > len(W): falha("'%s' passa do fim das palavras." % txt)
            ev.append({'k': 'R', 't': fr(W[i]['t'] - 0.03), 'txt': txt, 'i': i,
                       'ws': [(ws[j], fr(W[i + j]['t'] - 0.03)) for j in range(n)]}); i += n
    else:
        _, a, pos, modo, linhas = it; i = a; L = []
        if pos not in ('alto', 'baixo') or modo not in ('fade', 'seco'): falha("bloco no índice %d: use 'alto'/'baixo' e 'fade'/'seco'." % a)
        for ln in linhas:
            T = []
            for txt, n, bold in ln:
                ws = txt.split(' ')
                if len(ws) != n: falha("'%s' tem %d palavras, mas foi marcado com %d." % (txt, len(ws), n))
                if i + n > len(W): falha("'%s' passa do fim das palavras." % txt)
                for j in range(n):
                    T.append({'txt': ws[j], 'bold': bold, 'blen': len(txt), 't': fr(W[i + j]['t'] - 0.03), 'd': W[i + j]['e'] - W[i + j]['t']})
                i += n
            L.append(T)
        ev.append({'k': 'B', 't': L[0][0]['t'], 'pos': pos, 'modo': modo, 'L': L, 'i': a})
    prox = i
if prox != len(W): falha("faltam palavras: o plano cobre %d de %d (próxima: '%s')." % (prox, len(W), W[prox]['w']))
ev.sort(key=lambda e: e['t'])
ev[0]['t'] = 0
for k, e in enumerate(ev):
    e['end'] = ev[k + 1]['t'] if k + 1 < len(ev) else DUR
    e['dur'] = round(e['end'] - e['t'], 3)
    if e['dur'] <= 0: falha("dois textos começam no mesmo instante perto de %.2f s; junte-os." % e['t'])

# ---- REC-02: saltos de enquadramento em toda emenda + viradas de frase em planos longos
emendas = [fr(s['out_in']) for s in M['segs'][1:]]
ex = cfg.get('cortes_extras', 'auto')
if ex == 'auto':
    cand = [fr(W[i]['t'] - 0.07) for i in inicios[1:]]
    extras = []; marcos = sorted(emendas)
    for c in cand:
        ant = max([0] + [m for m in marcos + extras if m <= c])
        seg = min([DUR] + [m for m in marcos if m > c])
        if c - ant >= 2.2 and seg - c >= 0.6: extras.append(c)
else:
    extras = [fr(W[i]['t'] - 0.07) for i in ex]
cuts = sorted(set(emendas + extras))
cc = cuts[:1]
for c in cuts[1:]:
    if c - cc[-1] >= 0.45: cc.append(c)
    elif c in emendas: cc[-1] = c
NIV = [1.0, 1.16, 1.04, 1.2]
zoom = [(0, NIV[0])] + [(c, NIV[(k + 1) % 4]) for k, c in enumerate(cc)]

res = []
for e in ev:
    d = {k: v for k, v in e.items() if k not in ('L', 'ws')}
    if e['k'] == 'B': d['texto'] = ' / '.join(' '.join(t['txt'] for t in ln) for ln in e['L'])
    res.append(d)
json.dump({'cortes': zoom, 'eventos': res}, open(os.path.join(P, 'plano_resolvido.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# ---- medidas: escalam com a altura da faixa (608 px -> 60 px; 938 px -> 78 px)
TOP = (1920 - FH) // 2
REGPX = max(52, min(78, round(60 + (FH - 608) * 18 / 330)))
K = REGPX / 60
px = lambda v: int(round(v * K))
ESQ = cfg.get('lado_alto', 'esquerda') != 'direita'
lado = {'alto': -1 if ESQ else 1, 'baixo': 1 if ESQ else -1}   # de onde vem o negrito: -1 esquerda, +1 direita

# ---- legendas.html
H = []; J = []
esc = html.escape
for n, e in enumerate(ev):
    cid = "c%03d" % n
    if e['k'] == 'R':
        sp = []
        for j, (wd, wt) in enumerate(e['ws']):
            wid = "%sw%d" % (cid, j)
            sp.append('<span id="%s" class="w">%s</span>' % (wid, esc(wd)))
            J.append('tl.fromTo("#%s",{opacity:0},{opacity:1,duration:0.001,ease:"none"},%.3f);' % (wid, max(0, max(wt, e['t']) - 0.001)))
        H.append('<div id="%s" class="clip run" data-start="%.3f" data-duration="%.3f" data-track-index="1">%s</div>' % (cid, e['t'], e['dur'], ' '.join(sp)))
        continue
    rows = []; seen = False; w = 0; sg = lado[e['pos']]
    for ln in e['L']:
        hasb = any(t['bold'] for t in ln)
        cls = 'ln' + (' lb' if hasb else (' la' if seen else ' lf'))
        sp = []
        for t in ln:
            wid = "%sw%d" % (cid, w); w += 1
            size = ''
            if t['bold']:
                n_ch = t['blen']
                size = ' style="font-size:%dpx"' % px(104 if n_ch <= 6 else 96 if n_ch <= 9 else 86 if n_ch <= 12 else 76)
            sp.append('<span id="%s" class="w%s"%s>%s</span>' % (wid, ' k' if t['bold'] else '', size, esc(t['txt'])))
            if e['modo'] == 'fade' and t['bold']:
                # negrito: desliza inteiro com desfoque e desacelera; nunca recorta/"abre" a palavra
                d = min(15, max(8, round(0.8 * t['d'] * FPS))) / FPS
                ultima = ln is e['L'][-1] and len(ln) == 1 and len(e['L']) > 1
                de = 'x:0,y:%d' % px(46) if ultima else 'x:%d,y:0' % (sg * px(70))
                J.append('tl.fromTo("#%s",{opacity:0,%s,filter:"blur(10px)"},{opacity:1,x:0,y:0,filter:"blur(0px)",duration:%.3f,ease:"expo.out"},%.3f);' % (wid, de, d, t['t']))
            elif e['modo'] == 'fade':
                # regular: antes do negrito sobe de baixo; depois do negrito desce de cima; na linha do negrito vem do lado dele
                if hasb: de = 'x:%d,y:0' % (sg * px(36))
                elif seen: de = 'x:0,y:%d' % -px(28)
                else: de = 'x:0,y:%d' % px(30)
                J.append('tl.fromTo("#%s",{opacity:0,%s,filter:"blur(5px)"},{opacity:1,x:0,y:0,filter:"blur(0px)",duration:0.27,ease:"power3.out"},%.3f);' % (wid, de, t['t']))
            else:
                J.append('tl.fromTo("#%s",{opacity:0},{opacity:1,duration:0.001,ease:"none"},%.3f);' % (wid, max(0, t['t'] - 0.001)))
        if hasb: seen = True
        rows.append('<div class="%s">%s</div>' % (cls, ' '.join(sp)))
    H.append('<div id="%s" class="clip blk %s" data-start="%.3f" data-duration="%.3f" data-track-index="1" data-layout-allow-overflow>%s</div>' % (cid, e['pos'], e['t'], e['dur'], ''.join(rows)))

faces = ''; familia = '"Inter", sans-serif'
if cfg.get('fonte_regular') and cfg.get('fonte_negrito'):
    faces = ('    @font-face { font-family: "HelvRef"; src: url("%s"); font-weight: 400; }\n'
             '    @font-face { font-family: "HelvRef"; src: url("%s"); font-weight: 700; }\n') % (cfg['fonte_regular'], cfg['fonte_negrito'])
    familia = '"HelvRef", sans-serif'
else:
    print("AVISO: fontes Helvetica não configuradas; texto em Inter.")
sombra = ' text-shadow: 0 0 30px rgba(0, 0, 0, 0.85), 0 0 12px rgba(0, 0, 0, 0.6), 0 1px 4px rgba(0, 0, 0, 0.45);' if cfg.get('sombra', True) else ''
alto_css = ('left: %dpx; align-items: flex-start;' % 60) if ESQ else ('right: %dpx; align-items: flex-end;' % 60)
RUNPX = px(64)
LEG = '''<template>
  <style>
@@FACES@@    #root { position: absolute; inset: 0; font-family: @@FAM@@; color: #fcfbfd; letter-spacing: -0.03em;@@SOMBRA@@ }
    .run { position: absolute; left: 0; width: 1080px; top: @@RUNTOP@@px; height: @@RUNH@@px; text-align: center; font-size: @@RUNPX@@px; line-height: @@RUNH@@px; white-space: nowrap; }
    .blk { position: absolute; display: flex; flex-direction: column; width: max-content; }
    .blk.alto { @@ALTO@@ top: @@ALTOTOP@@px; }
    .blk.baixo { left: 540px; top: @@BAIXOTOP@@px; transform: translateX(-50%); align-items: center; }
    .ln { font-size: @@REGPX@@px; line-height: @@LH@@px; white-space: nowrap; }
    .ln.lb { line-height: 1; padding: 6px 0 8px; }
    .blk.baixo .lf { align-self: flex-start; }
    .blk.baixo .la { align-self: flex-end; }
    .w { display: inline-block; opacity: 0; }
    .w.k { font-weight: 700; letter-spacing: -0.035em; }
  </style>
  <div id="root" data-composition-id="legendas" data-width="1080" data-height="1920">
@@H@@
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
@@J@@
    window.__timelines["legendas"] = tl;
  </script>
</template>
'''
rep = {'@@FACES@@': faces, '@@FAM@@': familia, '@@SOMBRA@@': sombra, '@@ALTO@@': alto_css,
       '@@RUNTOP@@': str(TOP + round(0.668 * FH)), '@@RUNH@@': str(px(76)), '@@RUNPX@@': str(RUNPX),
       '@@ALTOTOP@@': str(TOP + px(28)), '@@BAIXOTOP@@': str(TOP + round(0.572 * FH)),
       '@@REGPX@@': str(REGPX), '@@LH@@': str(px(56)),
       '@@H@@': '\n'.join('    ' + h for h in H), '@@J@@': '\n'.join('    ' + j for j in J)}
for k, v in rep.items(): LEG = LEG.replace(k, v)
os.makedirs(os.path.join(P, 'hf', 'compositions'), exist_ok=True)
open(os.path.join(P, 'hf', 'compositions', 'legendas.html'), 'w', encoding='utf-8').write(LEG)

mus = cfg.get('musica')
trilha = ''
if mus:
    if not os.path.isfile(os.path.join(P, 'hf', mus['arquivo'])): sys.exit("Música não encontrada em hf/" + mus['arquivo'])
    trilha = ('      <audio id="trilha" class="clip" src="%s" data-start="0" data-duration="@@D@@" data-media-start="%s" data-track-index="2" data-volume="%s" data-fade-in="0.3" data-fade-out="1.2"></audio>\n'
              % (mus['arquivo'], mus.get('inicio', 0), mus.get('volume', 0.06)))
else:
    print("AVISO: sem música em config.json; o vídeo sai só com a voz.")
IDX = '''<!doctype html>
<html lang="pt-BR" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000; }
      #root { position: relative; width: 1080px; height: 1920px; background: #000; }
      /* faixa de imagem central, com pretos em cima e embaixo */
      #faixa { position: absolute; left: 0; top: @@TOP@@px; width: 1080px; height: @@FH@@px; overflow: hidden; }
      #zoom { position: absolute; inset: 0; }
      #base { position: absolute; left: 0; top: 0; width: 1080px; height: @@FH@@px; object-fit: cover; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="@@D@@" data-width="1080" data-height="1920" data-fps="30">
      <div id="faixa" data-layout-allow-overflow>
        <div id="zoom">
          <video id="base" class="clip" src="assets/base.mp4" data-start="0" data-duration="@@D@@" data-track-index="0" playsinline data-has-audio="true"></video>
        </div>
      </div>
@@TRILHA@@      <div id="legendas" data-composition-id="legendas" data-composition-src="compositions/legendas.html" data-start="0" data-duration="@@D@@" data-track-index="3" data-track-kind="captions" data-width="1080" data-height="1920"></div>
    </div>
    <script>
      // Cortes secos com salto de enquadramento: só muda a escala, sem animação.
      const tl = gsap.timeline({ paused: true });
      tl.set("#zoom", { scale: 1, transformOrigin: "@@ORIGEM@@" }, 0);
@@Z@@
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
'''
Z = '\n'.join('      tl.set("#zoom", { scale: %s }, %.3f);' % (s, t) for t, s in zoom if t > 0)
IDX = (IDX.replace('@@TRILHA@@', trilha).replace('@@D@@', '%.3f' % DUR).replace('@@Z@@', Z)
          .replace('@@TOP@@', str(TOP)).replace('@@FH@@', str(FH)).replace('@@ORIGEM@@', cfg.get('origem_zoom', '62% 30%')))
open(os.path.join(P, 'hf', 'index.html'), 'w', encoding='utf-8').write(IDX)

nb = [e for e in ev if e['k'] == 'B']
planos = [round(zoom[k + 1][0] - zoom[k][0], 1) for k in range(len(zoom) - 1)] + [round(DUR - zoom[-1][0], 1)]
print("%d eventos de texto | %d blocos (%d animados, %d secos) | %d saltos de enquadramento" % (len(ev), len(nb), sum(e['modo'] == 'fade' for e in nb), sum(e['modo'] == 'seco' for e in nb), len(zoom) - 1))
print("Planos (s): menor %.1f, maior %.1f" % (min(planos), max(planos)))
print("Texto regular %d px, faixa 1080x%d a partir de y=%d" % (REGPX, FH, TOP))
print("Agora, em hf/:  npx hyperframes check --json   e depois snapshot para conferir quadros.")
