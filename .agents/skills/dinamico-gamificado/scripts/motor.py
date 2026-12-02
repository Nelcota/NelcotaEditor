# Motor do estilo "Dinamico gamificado" para HyperFrames (1080x1920, 30 fps).
# Um plano (veja plano_exemplo.py) importa este modulo, chama iniciar(), descreve a edicao
# com as funcoes abaixo e termina com finalizar(). Saidas: <proj>/index.html,
# <dados>/sfx.json (eventos de som para o mix.py) e <dados>/cuts.json (faixas do recorte).
# Todos os tempos sao segundos na linha do tempo do CORTE (assets/corte.mp4).
import json, html, os, sys
try: sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception: pass

VERDE = "#B5CC52"
F = 1 / 30
# enquadramentos: (escala, origem).  A = bruto inteiro (cartoes), T = texto no topo,
# M = medio, C = close.  Origem no topo para nunca abrir borda vazia.
A_ = (1.0, "50% 0%"); T_ = (1.08, "50% 0%"); M_ = (1.18, "50% 0%"); C_ = (1.36, "50% 30%")
TOPO, TAM, SER = 172, 108, 232      # palavra grande: topo e tamanho; topo da linha serifada de fecho
FANT_TOPO, FANT_TAM = 1150, 148     # palavra transparente dos closes: sempre a mesma linha e o mesmo tamanho
LEG_TOPO = 1180                     # legenda pequena

_S = {}
def iniciar(proj, dados=None):
    """proj: pasta do projeto HyperFrames; dados: pasta com palavras_corte.json e corte.json (padrao <proj>/dados)."""
    dados = dados or os.path.join(proj, "dados")
    _S.update(proj=proj, dados=dados, J=[], SFX=[], back=[], front=[], cards=[], n=0, rec=[],
              W=json.load(open(os.path.join(dados, "palavras_corte.json"), encoding="utf-8")),
              dur=round(json.load(open(os.path.join(dados, "corte.json")))["dur"], 4))
    return _S["dur"]

def _id(p):
    _S["n"] += 1; return f"{p}{_S['n']}"
def _lay(nome): return _S["back"] if nome == "tras" else _S["front"]
def _fade(i, t1, q): _S["J"].append(f'tl.to("#{i}i",{{opacity:0,duration:{q*F:.3f},ease:"none"}},{t1-q*F-0.002:.4f});')

def texto(camada, tipo, txt, t0, t1, topo, tam, cor="#fff", op=1, dx=0, anim=None, quadros=8, fade=0, esq=None, som=None, trilha=3):
    """camada: 'tras' (atras da pessoa, exige recorte) | 'frente'.  tipo: 'sans' | 'serif'.
    anim: None (aparece seco) | 'cai' (desce de fora do quadro) | 'sobe' (nasce de tras de uma mascara)
          | 'revela' (esquerda->direita) | 'desliza' (surge e desliza da direita).
    fade: quadros de fade na saida (0 = some no corte).  esq: x fixo em px (senao centraliza, com desvio dx).
    som: None = automatico: SO o lettering de destaque (cor VERDE) faz som (whoosh se animado, pop se seco);
         palavra comum entra muda.  'ding' | 'whoosh' | 'pop_soft' forcam um som; '' = sem som."""
    i = _id("t"); J = _S["J"]
    pos = f"left:{dx}px;width:1080px;text-align:center;" if esq is None else f"left:{esq}px;text-align:left;"
    mask = "overflow:hidden;" if anim == "sobe" else ""
    _lay(camada).append(f'<div id="{i}" class="clip tx {tipo}" data-start="{t0:.4f}" data-duration="{t1-t0:.4f}" data-track-index="{trilha}" data-layout-allow-overlap data-layout-allow-overflow style="top:{topo}px;font-size:{tam}px;{pos}{mask}"><span id="{i}i" class="in" style="color:{cor};opacity:{op}">{html.escape(txt)}</span></div>')
    a = quadros * F
    if som is None: som = ("whoosh" if anim else "pop_soft") if cor == VERDE else ""     # som so em lettering de destaque
    if som: _S["SFX"].append((t0, som, 0))
    if anim == "cai":    J.append(f'tl.fromTo("#{i}i",{{y:-{int(topo+tam*1.3)}}},{{y:0,duration:{a:.3f},ease:"power3.out"}},{t0:.4f});')
    if anim == "sobe":   J.append(f'tl.fromTo("#{i}i",{{yPercent:110}},{{yPercent:0,duration:{a:.3f},ease:"power3.out"}},{t0:.4f});')
    if anim == "revela": J.append(f'tl.fromTo("#{i}i",{{clipPath:"inset(-20% 100% -30% -5%)"}},{{clipPath:"inset(-20% -5% -30% -5%)",duration:{a:.3f},ease:"power1.out"}},{t0:.4f});')
    if anim == "desliza":
        J.append(f'tl.fromTo("#{i}i",{{x:190,clipPath:"inset(100% 0% 0% 0%)"}},{{x:190,clipPath:"inset(0% 0% 0% 0%)",duration:0.08,ease:"none"}},{t0:.4f});')
        J.append(f'tl.to("#{i}i",{{x:0,duration:{6*F:.3f},ease:"power3.out"}},{t0+0.08:.4f});')
    if fade: _fade(i, t1, fade)

def manuscrito(camada, txt, t0, t1, topo, esq, tam=54, cor="#fff", fade=0, digita=True, cps=21, contorno=False, trilha=5):
    """Letra de mao em maiusculas, digitada letra a letra com som de teclado.
    cps = letras por segundo (21 = ritmo da referencia).  REGRA: o texto precisa terminar de aparecer
    antes do fim, com folga: len(txt)/cps + 0.4 s <= t1 - t0.  Se nao couber, aumente cps (40-45) ou encurte."""
    i = _id("h"); J = _S["J"]
    if digita and len(txt) / cps + 0.3 > t1 - t0:
        print(f"AVISO: '{txt}' nao termina de digitar ({len(txt)/cps:.2f} s em {t1-t0:.2f} s) - aumente cps")
    spans = "".join(f'<span class="ch">{html.escape(c) if c != " " else "&nbsp;"}</span>' for c in txt)
    _lay(camada).append(f'<div id="{i}" class="clip tx {"hand ol" if contorno else "hand"}" data-start="{t0:.4f}" data-duration="{t1-t0:.4f}" data-track-index="{trilha}" data-layout-allow-overlap data-layout-allow-overflow style="top:{topo}px;left:{esq}px;font-size:{tam}px;color:{cor}"><span id="{i}i" class="in">{spans}</span></div>')
    if digita:
        _S["SFX"].append((t0 + 0.02, "typing", len(txt) / cps))
        J.append(f'tl.fromTo("#{i} .ch",{{opacity:0}},{{opacity:1,duration:0.001,stagger:{1/cps:.4f},ease:"none"}},{t0+0.02:.4f});')
    if fade: _fade(i, t1, fade)

def legendas(a, b, trocar=None):
    """Legenda pequena (1-3 palavras, troca seca) entre a e b. So use enquanto ha cartao na tela.
    trocar: {palavra_errada: correcao} para consertar a transcricao (ex.: {'$97': 'R$ 97', 'R': ''})."""
    trocar = trocar or {}
    ws = [(s, e, trocar.get(w.strip(".,?!"), None), w) for s, e, w in _S["W"] if a - 0.05 <= s < b]
    ws = [(s, e, (t + w[len(w.rstrip(".,?!")):]) if t is not None else w) for s, e, t, w in ws if t != ""]
    grupos, cur = [], []
    for s, e, w in ws:
        if cur and (len(cur) >= 3 or len(" ".join(x[2] for x in cur) + " " + w) > 17 or cur[-1][2][-1] in ".,?!"):
            grupos.append(cur); cur = []
        cur.append((s, e, w))
    if cur: grupos.append(cur)
    for k, g in enumerate(grupos):
        t0 = max(g[0][0], a); t1 = min(grupos[k+1][0][0] if k + 1 < len(grupos) else b, b)
        if t1 - t0 < 0.03: continue
        i = _id("c")
        _S["front"].append(f'<div id="{i}" class="clip tx cap" data-start="{t0:.4f}" data-duration="{t1-t0:.4f}" data-track-index="7" data-layout-allow-overlap style="top:{LEG_TOPO}px;left:0;width:1080px;text-align:center"><span>{html.escape(" ".join(x[2] for x in g))}</span></div>')

def cartao_video(arq, t0, t1, x, y, w, h, entra, sai=None, inicio_midia=0):
    """Cartao arredondado com video (assets/ins/<arq>), atras da pessoa.
    entra: ('desce'|'fade', tempo, quadros).  sai: ('esquerda', tempo, quadros) ou None (some no corte)."""
    i = _id("k"); J = _S["J"]
    _S["cards"].append(f'<div id="{i}" class="card" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px"><video id="{i}v" class="clip" src="assets/ins/{arq}" muted playsinline data-start="{t0:.4f}" data-duration="{t1-t0:.4f}" data-media-start="{inicio_midia}" data-track-index="2"></video></div>')
    tipo, te, q = entra
    _S["SFX"].append((te, "whoosh", 0))
    if tipo == "desce": J.append(f'tl.fromTo("#{i}",{{opacity:0,y:-90}},{{opacity:1,y:0,duration:{q*F:.3f},ease:"power2.out"}},{te:.4f});')
    if tipo == "fade":  J.append(f'tl.fromTo("#{i}",{{opacity:0}},{{opacity:1,duration:{q*F:.3f},ease:"none"}},{te:.4f});')
    if sai:
        tipo, te, q = sai
        _S["SFX"].append((te, "whoosh", 0))
        J.append(f'tl.to("#{i}",{{x:-900,duration:{q*F:.3f},ease:"power2.in"}},{te:.4f});')

def cartao_foto(arq, t0, t1, x, y, w, h, entra, quadros=6, fade=0):
    """Capa parada (assets/ins/<arq>) atras da pessoa; entra em fade descendo 24 px, sem som
    (use som_em(t, 'whoosh') uma vez para a faixa ou grade inteira)."""
    i = _id("s")
    _S["back"].append(f'<div id="{i}" class="clip sc" data-start="{t0:.4f}" data-duration="{t1-t0:.4f}" data-track-index="2" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px"><div id="{i}i" class="scin"><img src="assets/ins/{arq}" alt=""></div></div>')
    _S["J"].append(f'tl.fromTo("#{i}i",{{opacity:0,y:-24}},{{opacity:1,y:0,duration:{quadros*F:.3f},ease:"power2.out"}},{entra:.4f});')
    if fade: _fade(i, t1, fade)

def som_em(t, tipo="whoosh"):
    """Um efeito avulso no tempo t (ex.: um whoosh para a grade de capas inteira)."""
    _S["SFX"].append((t, tipo, 0))

def enquadra(t, escala, origem):
    """Troca seca de enquadramento no tempo t (use sempre no mesmo quadro de um corte da fala)."""
    _S["J"].append(f'tl.set(".vw",{{scale:{escala},transformOrigin:"{origem}"}},{max(t-0.001,0):.4f});')

def aproxima(t0, t1, e0=1.04, e1=1.10):
    """Aproximacao lenta (so no gancho)."""
    _S["J"].append(f'tl.fromTo(".vw",{{scale:{e0},transformOrigin:"50% 0%"}},{{scale:{e1},duration:{t1-t0:.3f},ease:"none"}},{t0:.4f});')

def palavras_grandes(seq, fim):
    """Palavra a palavra no topo, atras da pessoa. seq: [(texto, tempo, opacidade[, tamanho])].
    opacidade 1 = palavra de peso, .5 = palavra de passagem. A ultima fica ate `fim` e sai em fade de 8 quadros."""
    for k, it in enumerate(seq):
        t1 = seq[k+1][1] if k + 1 < len(seq) else fim
        texto("tras", "sans", it[0], it[1], t1, TOPO, it[3] if len(it) > 3 else TAM, op=it[2], fade=(8 if k + 1 == len(seq) else 0))

def fantasma(txt, t0, t1):
    """Palavra transparente dos closes. REGRA: cobrir a fala INTEIRA do close, em grupos de ate 13 letras,
    sempre na mesma linha e no mesmo tamanho (nao descer, nao empilhar)."""
    if len(txt) > 13: print(f"AVISO: '{txt}' tem mais de 13 letras e pode encostar na borda - divida em dois")
    texto("frente", "sans", txt, t0, t1, FANT_TOPO, FANT_TAM, op=0.36, trilha=6)

def recorte(a, b):
    """Declara uma faixa em que algo passa ATRAS da pessoa (camada 'tras' ou cartoes). So essas faixas sao recortadas."""
    _S["rec"].append((round(a, 4), round(b - a, 4)))

_CSS = """
      @font-face { font-family: "Instrument Serif"; font-style: italic; src: url("assets/fonts/InstrumentSerif-Italic.ttf"); }
      @font-face { font-family: "Caveat Brush"; src: url("assets/fonts/CaveatBrush-Regular.ttf"); }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000; }
      #root { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
      .vw, .layer { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
      .vw video { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; object-fit: cover; }
      #wa { z-index: 1; } #back { z-index: 2; } #wb { z-index: 3; } #front { z-index: 4; }
      .tx { position: absolute; line-height: 1; white-space: nowrap; }
      .tx .in { display: inline-block; }
      .sans { font-family: "Inter"; font-weight: 700; letter-spacing: -0.055em; }
      .serif { font-family: "Instrument Serif"; font-style: italic; font-weight: 400; letter-spacing: -0.02em; padding: 0.12em 0 0.3em; }
      .serif .in { padding: 0 0.12em; }
      .hand { font-family: "Caveat Brush"; text-transform: uppercase; letter-spacing: 0.03em; }
      .hand.ol { text-shadow: 0 0 6px rgba(0,0,0,.9), 0 2px 3px rgba(0,0,0,.9); }
      .ch { display: inline-block; }
      .cap { font-family: "Inter"; font-weight: 600; font-size: 46px; color: #fff; letter-spacing: -0.01em; text-shadow: 0 2px 10px rgba(0,0,0,.75), 0 0 3px rgba(0,0,0,.6); }
      .card { position: absolute; border-radius: 48px; overflow: hidden; opacity: 0; }
      .card video { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }
      .sc { position: absolute; }
      .scin { width: 100%; height: 100%; border-radius: 30px; overflow: hidden; }
      .scin img { width: 100%; height: 100%; object-fit: cover; display: block; }
"""

def finalizar(com_som=True):
    S = _S; NL = "\n      "; D = S["dur"]
    json.dump(sorted(S["SFX"]), open(os.path.join(S["dados"], "sfx.json"), "w"))
    json.dump(S["rec"], open(os.path.join(S["dados"], "cuts.json"), "w"))
    cut = NL.join(f'<video id="cut{i+1}" class="clip" src="assets/cut{i+1}.webm" muted playsinline data-start="{s:.4f}" data-duration="{d:.4f}" data-media-start="0" data-track-index="1" data-layout-allow-occlusion></video>' for i, (s, d) in enumerate(S["rec"]))
    som = f'<audio id="som" class="clip" src="assets/som.wav" data-start="0" data-duration="{D}" data-volume="1" data-track-index="10"></audio>' if com_som else ""
    page = f"""<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>{_CSS}    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{D}" data-width="1080" data-height="1920" data-fps="30">
      <div id="wa" class="vw">
        <video id="base" class="clip" src="assets/corte.mp4" playsinline data-has-audio="true" data-start="0" data-duration="{D}" data-media-start="0" data-track-index="0"></video>
      </div>
      <div id="back" class="layer">
      {NL.join(S["cards"])}
      {NL.join(S["back"])}
      </div>
      <div id="wb" class="vw">
      {cut}
      </div>
      {som}
      <div id="front" class="layer">
      {NL.join(S["front"])}
      </div>
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      const tl = gsap.timeline({{ paused: true }});
      {NL.join(S["J"])}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
"""
    open(os.path.join(S["proj"], "index.html"), "w", encoding="utf-8").write(page)
    print("index.html ok |", len(S["back"]) + len(S["front"]), "textos/capas,", len(S["cards"]), "cartoes de video,", len(S["SFX"]), "sons,", len(S["rec"]), "faixas de recorte")
