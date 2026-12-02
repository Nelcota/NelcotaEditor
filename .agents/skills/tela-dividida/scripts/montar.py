# Monta o projeto HyperFrames do estilo "tela dividida com legenda na emenda".
# Antes: cortar.py -> hf/assets/apresentador.mp4 + pedacos.json ; transcrever esse corte -> corte_palavras.json ; conferir_corte.py
# Uso: python -I -X utf8 montar.py --projeto <pasta> [--sem-video]     (--sem-video só reescreve o HTML)
# Lê <projeto>/projeto.json (ver references/receitas.md, seção "projeto.json").
import argparse, html, json, os, subprocess
import numpy as np, cv2

ap = argparse.ArgumentParser(); ap.add_argument('--projeto', required=True); ap.add_argument('--sem-video', action='store_true')
A = ap.parse_args(); BASE = os.path.abspath(A.projeto); SEM_VIDEO = A.sem_video
C = json.load(open(os.path.join(BASE, 'projeto.json'), encoding='utf8'))
HF = os.path.join(BASE, 'hf'); AS = os.path.join(HF, 'assets'); FPS = C.get('fps', 30)
os.makedirs(os.path.join(AS, 'sfx'), exist_ok=True); os.makedirs(os.path.join(HF, 'compositions'), exist_ok=True)
def caminho(p): return p if os.path.isabs(p) else os.path.join(BASE, p)
VID = C.get('video_apresentador', 'apresentador.mp4')

FONTES = C.get('fontes', {})                     # id -> {arquivo, tipo, topo, sem_desfoque, borrar}
GRADE = C.get('grade', [])                       # 6 ids de fonte para a grade 3x2
BR = C['broll']                                  # por frase: [[palavra que dispara ou null, fonte, início na fonte], ...]
SETAS = C.get('setas', [])                       # [[frase, "palavra"]]
LEGENDA_BAIXA = set(C.get('legenda_baixa', []))  # frases em tela cheia em que a legenda desce
SFX = C.get('sfx', [])                           # [[frase, palavra ou null, arquivo, volume, duração máx, atraso]]
MUSICA = C.get('musica')                         # {arquivo, inicio, volume} ou ausente
ID = C.get('identidade', {})
FONTE_LEG = ID.get('fonte', 'Inter'); PESO = ID.get('peso', 600); CORPO_PX = ID.get('corpo', 57)
COR_CAIXA = ID.get('cor_caixa', '#fff'); COR_TEXTO = ID.get('cor_texto', '#000'); COR_SETA = ID.get('cor_seta', '#ff0000')
EMENDA = 952                                     # y da emenda: painel de cima 0–952, de baixo 952–1920

def run(cmd): subprocess.run(cmd, check=True)
def q(x): return round(x * FPS) / FPS
def n(x): return f'{x:.4f}'.rstrip('0').rstrip('.')

P = json.load(open(os.path.join(BASE, 'pedacos.json')))
TOTAL = P['total']; FR = P['frases']
assert len(FR) == len(BR), f'projeto.json tem b-roll para {len(BR)} frases, mas o corte tem {len(FR)}'

# ---------- legendas: sempre da transcrição do PRÓPRIO corte ----------
def limpar(w): return w.strip().strip('.,!?…').replace('...', '').lower()
def palavras(p):
    d = json.load(open(p, encoding='utf8'))
    d = d.get('words', d) if isinstance(d, dict) else d
    return [(w['start'], w['end'], w.get('text') or w.get('word')) if isinstance(w, dict) else (w[0], w[1], w[2]) for w in d]
W = [(s, e, limpar(x)) for s, e, x in palavras(os.path.join(BASE, 'corte_palavras.json')) if limpar(x)]
caps = []
for s, e, x in W:
    ks = [k for k, f in enumerate(FR) if f['inicio'] - 0.06 <= s]
    caps.append([ks[-1] if ks else 0, s, e, x])
for k, c in enumerate(caps):
    c[1] = q(c[1])
    if k and c[1] < caps[k - 1][1] + 3 / FPS: c[1] = round(caps[k - 1][1] + 3 / FPS, 4)
for k, c in enumerate(caps):
    prox = caps[k + 1][1] if k + 1 < len(caps) else TOTAL
    c[2] = q(max(min(c[2], c[1] + 0.07 * len(c[3]) + 0.3), c[1] + 3 / FPS))
    if prox - c[2] < 0.12: c[2] = prox           # some nas pausas; emenda na próxima palavra quando a pausa é curta
    c[2] = min(c[2], prox)
caps = [c for c in caps if c[2] > c[1]]
def t_palavra(fi, pal, minimo=0.0):
    cand = [c for c in caps if c[0] == fi and c[3] == pal and c[1] >= FR[fi]['inicio'] + minimo]
    return cand[0][1] if cand else None

# ---------- b-rolls ----------
brolls = []
for fi, bl in enumerate(BR):
    pts = []
    for item in bl:
        gat, fonte, off = item[0], item[1], (item[2] if len(item) > 2 else 0)
        assert fonte in ('CHEIO', 'GRADE') or fonte in FONTES, f'frase {fi}: fonte "{fonte}" não está em "fontes"'
        t = q(FR[fi]['inicio']) if gat is None else (t_palavra(fi, gat, 1.0) or q(FR[fi]['inicio']))
        pts.append((t, fonte, off))
    for k, (t, fonte, off) in enumerate(pts):
        fim = pts[k + 1][0] if k + 1 < len(pts) else q(FR[fi]['fim'])
        brolls.append((t, round(fim - t, 4), fonte, off, fi))

# ---------- posição dos olhos por frase (recorte do painel de baixo) ----------
# Heurística por cor de pele; "olhos" no projeto.json sobrepõe por frase: {"19": [540, 900]}.
def rosto(f):
    g = cv2.resize(f, (270, 480)); ycc = cv2.cvtColor(g, cv2.COLOR_BGR2YCrCb)
    m = ((ycc[:, :, 1] > 138) & (ycc[:, :, 1] < 175) & (ycc[:, :, 2] > 95) & (ycc[:, :, 2] < 128) & (ycc[:, :, 0] > 110)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    nl, lab, st, cen = cv2.connectedComponentsWithStats(m); best = None
    for k in range(1, nl):
        x, y, w, h, ar = st[k]
        if ar < 2500 or cen[k][1] > 300: continue
        if best is None or ar > best[4]: best = (x, y, w, h, ar)
    return best
cap = cv2.VideoCapture(os.path.join(AS, VID)); olhos = {}
for fi, f in enumerate(FR):
    if str(fi) in C.get('olhos', {}): olhos[fi] = tuple(C['olhos'][str(fi)]); continue
    ys = []; xs = []
    for t in np.linspace(f['inicio'] + 0.15, f['fim'] - 0.15, 7):
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000); ok, fr = cap.read()
        if not ok: continue
        r = rosto(fr)
        if r:
            x, y, w, h, _a = r; hh = min(h, w * 1.35); ys.append((y + 0.42 * hh) * 4); xs.append((x + w / 2) * 4)
    olhos[fi] = (float(np.clip(np.median(xs), 440, 640)) if xs else 540.0, float(np.clip(np.median(ys), 450, 1000)) if ys else 600.0)

# ---------- encodes dos b-rolls, música e efeitos ----------
ENC = C.get('encoder', ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18']) + ['-g', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
# desfoque gradual do terço de baixo do painel: é onde ficam as legendas do próprio vídeo de exemplo
DESF = ("format=yuv420p,split[o][b];[b]gblur=sigma=22[bb];"
        "color=c=black:s=1080x952,format=yuv420p,geq=lum='255*clip((Y-640)/110,0,1)':cb='255*clip((Y*2-640)/110,0,1)':cr='255*clip((Y*2-640)/110,0,1)'[m];"
        "[o][bb][m]maskedmerge")
def recorte(fo):
    tipo = fo.get('tipo', 'vertical')
    if tipo == 'horizontal': return 'crop=ih*1080/952:ih:(iw-ow)/2:0'                       # 16:9 de verdade
    if tipo == 'horizontal_em_vertical': return 'crop=ih*0.3164*1080/952:ih*0.3164:(iw-ow)/2:ih*0.342'   # 16:9 com barras dentro de um 9:16
    return f"crop=iw:iw*952/1080:0:ih*{fo.get('topo', 0.06)}"                             # vertical: janela começando em "topo" (0–1)
if not SEM_VIDEO:
    for k, (t, d, fonte, off, fi) in enumerate(brolls):
        saida = os.path.join(AS, f'b{k + 1:02d}.mp4')
        if fonte == 'CHEIO': continue
        if fonte == 'GRADE':
            ins = []; fcg = []
            for j, ff in enumerate(GRADE):
                ins += ['-ss', str(off + j * 3), '-t', f'{d + 0.2:.3f}', '-i', caminho(FONTES[ff]['arquivo'])]
                fcg.append(f'[{j}:v]fps={FPS},crop=iw:iw*476/360:0:ih*0.08,scale=360:476,setsar=1[g{j}]')
            fcg.append(''.join(f'[g{j}]' for j in range(6)) + 'xstack=inputs=6:layout=0_0|360_0|720_0|0_476|360_476|720_476[v]')
            run(['ffmpeg', '-v', 'error', '-y'] + ins + ['-filter_complex', ';'.join(fcg), '-map', '[v]', '-t', f'{d:.4f}', '-an'] + ENC + [saida])
        else:
            fo = FONTES[fonte]
            fc = f'[0:v]fps={FPS},{recorte(fo)},scale=1080:952:flags=bicubic,setsar=1'
            if fo.get('borrar'):                 # rosto de terceiros: [x0, y0, x1, y1] no painel 1080x952
                x0, y0, x1, y1 = fo['borrar']
                e = f"255*clip(min(min(X*K-{x0},{x1}-X*K),min(Y*K-{y0},{y1}-Y*K))/40,0,1)"
                fc += (f",format=yuv420p,split[o][b];[b]gblur=sigma=45[bb];color=c=black:s=1080x952,format=yuv420p,"
                       f"geq=lum='{e.replace('K', '1')}':cb='{e.replace('K', '2')}':cr='{e.replace('K', '2')}'[m];[o][bb][m]maskedmerge")
            fc += '[v]' if fo.get('sem_desfoque') else f',{DESF}[v]'
            run(['ffmpeg', '-v', 'error', '-y', '-ss', str(off), '-i', caminho(fo['arquivo']), '-t', f'{d:.4f}', '-filter_complex', fc, '-map', '[v]', '-an'] + ENC + [saida])
            if os.path.getsize(saida) < 2000: raise SystemExit(f'b-roll vazio: {saida} (fonte {fonte}, início {off}). Confira o início e os tempos do arquivo.')
    if MUSICA:
        run(['ffmpeg', '-v', 'error', '-y', '-ss', str(MUSICA.get('inicio', 0)), '-t', f'{TOTAL:.3f}', '-i', caminho(MUSICA['arquivo']),
             '-af', f'afade=t=in:d=0.5,afade=t=out:st={TOTAL - 1.5:.3f}:d=1.5', '-c:a', 'libmp3lame', '-b:a', '192k', os.path.join(AS, 'musica.mp3')])

sfx_html = ''
for k, (fi, pal, arq_src, vol, dmax, atraso) in enumerate(SFX):
    t = FR[fi]['inicio'] if pal is None else t_palavra(fi, pal)
    if t is None: print('EFEITO SEM PALAVRA (não entrou):', fi, pal); continue
    t = q(max(0, t + atraso)); arq = f'assets/sfx/s{k + 1:02d}.mp3'
    if not SEM_VIDEO:
        run(['ffmpeg', '-v', 'error', '-y', '-i', caminho(arq_src), '-t', str(dmax), '-af', f'afade=t=out:st={dmax - 0.25:.2f}:d=0.25',
             '-c:a', 'libmp3lame', '-b:a', '192k', os.path.join(HF, arq)])
    d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(HF, arq)]))
    d = min(d, TOTAL - t); nome = os.path.splitext(os.path.basename(arq_src))[0]
    sfx_html += f'    <audio id="sfx{k + 1:02d}" class="clip" data-start="{n(t)}" data-duration="{n(q(d) - 1 / FPS)}" data-track-index="{9 + k % 3}" data-volume="{vol}" src="{arq}" title="{html.escape(nome)}"></audio>\n'

# ---------- seta desenhada (desenho próprio, proporções da referência; cruza a emenda apontando para cima) ----------
def seta():
    P0, P1, P2 = np.array([180., 1237.]), np.array([30., 1124.]), np.array([278., 812.])
    t = np.linspace(0, 1, 60)[:, None]; Cv = (1 - t) ** 2 * P0 + 2 * (1 - t) * t * P1 + t ** 2 * P2
    d = np.gradient(Cv, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; nn = np.stack([-d[:, 1], d[:, 0]], 1)
    w = 3 + 47 * np.linspace(0, 1, 60) ** 1.2
    tan = d[-1]; nr = nn[-1]; tip = Cv[-1] + tan * 112
    pts = list(Cv + nn * w[:, None] / 2) + [Cv[-1] + nr * 108, tip, Cv[-1] - nr * 108] + list((Cv - nn * w[:, None] / 2)[::-1])
    corpo = 'M' + ' L'.join(f'{p[0]:.1f},{p[1]:.1f}' for p in pts) + ' Z'
    lin = list(Cv) + [tip + tan * 20]
    return corpo, 'M' + ' L'.join(f'{p[0]:.1f},{p[1]:.1f}' for p in lin), float(np.linalg.norm(np.diff(np.array(lin), axis=0), axis=1).sum())
CORPO, LINHA, COMP = seta()

# ---------- HTML ----------
topo = []; cheios = []
for k, (t, d, fonte, off, fi) in enumerate(brolls):
    if fonte == 'CHEIO': cheios.append((t, d)); continue
    topo.append(f'      <video id="b{k + 1:02d}" class="clip" data-start="{n(t)}" data-duration="{n(d)}" data-track-index="2" src="assets/b{k + 1:02d}.mp4" muted playsinline style="z-index:{k + 2}"></video>')
setas_html = setas_js = ''
for k, (fi, pal) in enumerate(SETAS):
    t = t_palavra(fi, pal) or q(FR[fi]['inicio']); fim = q(FR[fi]['fim']); sid = f'seta{k + 1}'
    setas_html += f'''    <div id="{sid}" class="clip seta" data-start="{n(t)}" data-duration="{n(fim - t)}" data-track-index="6" data-layout-ignore>
      <svg viewBox="0 0 1080 1920" width="1080" height="1920">
        <defs><mask id="{sid}-m" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1920">
          <path id="{sid}-traco" d="{LINHA}" fill="none" stroke="#fff" stroke-width="300" stroke-dasharray="{COMP:.0f}" stroke-dashoffset="{COMP:.0f}"/></mask></defs>
        <path d="{CORPO}" fill="{COR_SETA}" stroke="#000" stroke-width="16" stroke-linejoin="miter" paint-order="stroke" mask="url(#{sid}-m)"/>
      </svg>
    </div>
'''
    setas_js += f'      tl.fromTo("#{sid}-traco", {{ attr: {{ "stroke-dashoffset": {COMP:.0f} }} }}, {{ attr: {{ "stroke-dashoffset": 0 }}, duration: 0.1, ease: "none" }}, {n(t)});\n'
cortes_js = ''
for fi, f in enumerate(FR):                      # alterna dois tamanhos de recorte a cada frase (disfarça a emenda)
    ex, ey = olhos[fi]; esc = 1.0 if fi % 2 == 0 else 1.05
    jan = max(0, min(1920 - 968, ey - 500))
    cortes_js += f'      tl.set("#baixo-mov", {{ y: {-jan:.0f}, scale: {esc}, transformOrigin: "{ex:.0f}px {ey:.0f}px" }}, {n(q(f["inicio"]))});\n'
cheio_html = cheio_js = ''
for j, (ct, cd) in enumerate(cheios):            # tela cheia: zoom linear de 5 %/s, limitado a +12 %
    cheio_html += f'''    <div id="cheio-mov{j + 1}" class="cheio-mov">
      <video id="cheio{j + 1}" class="clip cheio" data-start="{n(ct)}" data-duration="{n(cd)}" data-media-start="{n(ct)}" data-track-index="3" src="assets/{VID}" muted playsinline></video>
    </div>
'''
    cheio_js += f'      tl.fromTo("#cheio-mov{j + 1}", {{ scale: 1 }}, {{ scale: {1 + min(0.05 * cd, 0.12):.3f}, duration: {n(cd)}, ease: "none" }}, {n(ct)});\n'
musica_html = f'    <audio id="musica" class="clip" data-start="0" data-duration="{n(TOTAL)}" data-track-index="8" data-volume="{MUSICA.get("volume", 0.2)}" src="assets/musica.mp3"></audio>\n' if MUSICA else ''

index = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1080, height=1920">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
<style>
  html, body {{ margin: 0; background: #000; }}
  #root {{ position: relative; width: 1080px; height: 1920px; overflow: hidden; background: #000; font-family: {FONTE_LEG}, sans-serif; }}
  #topo {{ position: absolute; left: 0; top: 0; width: 1080px; height: 952px; overflow: hidden; z-index: 1; }}
  #topo video {{ position: absolute; left: 0; top: 0; width: 1080px; height: 952px; object-fit: cover; }}
  #baixo {{ position: absolute; left: 0; top: 952px; width: 1080px; height: 968px; overflow: hidden; z-index: 1; }}
  #baixo-mov, .cheio-mov {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }}
  .cheio-mov {{ z-index: 3; transform-origin: 540px 960px; pointer-events: none; }}
  #apresentador, .cheio {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; object-fit: cover; }}
  .seta {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; z-index: 5; }}
  #legendas {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; z-index: 6; }}
</style>
</head>
<body>
  <div id="root" data-composition-id="main" data-start="0" data-duration="{n(TOTAL)}" data-width="1080" data-height="1920" data-fps="{FPS}">
    <div id="topo">
{chr(10).join(topo)}
    </div>
    <div id="baixo">
      <div id="baixo-mov">
        <video id="apresentador" class="clip" data-start="0" data-duration="{n(TOTAL)}" data-track-index="1" src="assets/{VID}" data-has-audio="true" playsinline></video>
      </div>
    </div>
{cheio_html}{setas_html}    <div id="legendas" data-composition-id="legendas" data-composition-src="compositions/legendas.html" data-start="0" data-duration="{n(TOTAL)}" data-track-index="7" data-track-kind="captions" data-width="1080" data-height="1920"></div>
{musica_html}{sfx_html}  </div>
  <script>
    window.__timelines = window.__timelines || {{}};
    (function () {{
      const tl = gsap.timeline({{ paused: true }});
{cortes_js}{cheio_js}{setas_js}      window.__timelines["main"] = tl;
    }})();
  </script>
</body>
</html>
'''
open(os.path.join(HF, 'index.html'), 'w', encoding='utf8').write(index)

pal_html = pal_js = ''
for k, (fi, s, e, x) in enumerate(caps):
    pal_html += f'    <div id="p{k}" class="clip pal{" baixa" if fi in LEGENDA_BAIXA else ""}" data-start="{n(s)}" data-duration="{n(e - s)}" data-track-index="1"><span id="p{k}c" class="cx">{html.escape(x)}</span></div>\n'
    pal_js += f'    pop("#p{k}c", {n(s)});\n'
leg = f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; font-family: {FONTE_LEG}, sans-serif; }}
    .pal {{ position: absolute; left: 0; top: 916px; width: 1080px; height: 87px; text-align: center; }}
    .pal.baixa {{ top: 1240px; }}
    .cx {{ display: inline-block; background: {COR_CAIXA}; color: {COR_TEXTO}; font-weight: {PESO}; font-size: {CORPO_PX}px; line-height: 83px; height: 87px; padding: 0 13px; white-space: nowrap; letter-spacing: -0.2px; }}
  </style>
  <div id="root" data-composition-id="legendas" data-width="1080" data-height="1920">
{pal_html}  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    const pop = (sel, t) => tl.fromTo(sel, {{ scaleX: 0.8 }}, {{ scaleX: 1, duration: 0.05, ease: "power2.out" }}, t);
{pal_js}    window.__timelines["legendas"] = tl;
  </script>
</template>
'''
open(os.path.join(HF, 'compositions', 'legendas.html'), 'w', encoding='utf8').write(leg)
json.dump(dict(total=TOTAL, brolls=[dict(inicio=b[0], dur=b[1], fonte=b[2], inicio_fonte=b[3], frase=b[4]) for b in brolls], legendas=caps),
          open(os.path.join(BASE, 'plano.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('duração', TOTAL, '| palavras', len(caps), '| b-rolls', len(brolls))
for b in brolls: print(f'  {b[0]:6.2f} +{b[1]:5.2f}  {b[2]:12s} ' + ' '.join(c[3] for c in caps if c[0] == b[4] and b[0] - 0.01 <= c[1] < b[0] + b[1]))
