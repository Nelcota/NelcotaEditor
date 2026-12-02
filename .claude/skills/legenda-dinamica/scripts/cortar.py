# REC-01 — fala apertada com L-cut.
#   python cortar.py --projeto <pasta>
# Lê config.json e bruto/palavras.json; grava hf/assets/base.mp4 (faixa recortada, 1080 de largura),
# bruto/mapa_tempos.json (mapa bruto -> edição e palavras no tempo da edição) e imprime as pausas que sobraram.
# O vídeo corta rente à fala; o som de cada trecho continua por baixo do seguinte (cauda de até 0,10 s).
import argparse, json, os, subprocess, sys, wave
import numpy as np
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
try:
    from faster_whisper.vad import get_speech_timestamps, VadOptions
except ImportError:
    sys.exit("Falta o faster-whisper. Rode:  python -m pip install faster-whisper")

FPS = 30
PAD_IN, PAD_OUT = 0.02, 0.03     # folga de imagem antes/depois de cada fala
PRE, CAUDA = 0.03, 0.10          # som extra antes/depois de cada trecho (J-cut / L-cut)
JUNTA = 0.11                     # pausas menores que isso ficam como estão (não criar emenda de 2 quadros)

ap = argparse.ArgumentParser(); ap.add_argument("--projeto", required=True)
P = os.path.abspath(ap.parse_args().projeto)
cfg = json.load(open(os.path.join(P, "config.json"), encoding="utf-8"))
SRC = cfg["bruto"]; RETAKES = [tuple(r) for r in cfg.get("retakes", [])]; PROTEGE = [list(p) for p in cfg.get("protege", [])]
cw, ch, cx, cy = cfg["faixa"]
FH = int(round(1080 * ch / cw / 2)) * 2

def ler(p):
    w = wave.open(p)
    return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768

def falas(x, sil=80):
    return [(t['start'] / 16000, t['end'] / 16000) for t in get_speech_timestamps(x, VadOptions(min_silence_duration_ms=sil, speech_pad_ms=0, threshold=0.5))]

a16 = os.path.join(P, "bruto", "a16.wav")
if not os.path.isfile(a16):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-vn", "-ac", "1", "-ar", "16000", a16], check=True)
sp = sorted([[a - PAD_IN, b + PAD_OUT] for a, b in falas(ler(a16))] + PROTEGE)
keep = []
for a, b in sp:
    a = max(0, a)
    if keep and a - keep[-1][1] < JUNTA: keep[-1][1] = max(keep[-1][1], b)
    else: keep.append([a, b])
out = []
for a, b in keep:                # tira as repetições de fala
    parts = [[a, b]]
    for ra, rb in RETAKES:
        nx = []
        for pa, pb in parts:
            if rb <= pa or ra >= pb: nx.append([pa, pb]); continue
            if pa < ra: nx.append([pa, ra])
            if pb > rb: nx.append([rb, pb])
        parts = nx
    out += [p for p in parts if p[1] - p[0] > 0.06]
keep = out

f = lambda v: round(v * FPS)
segs = []; o = 0
for a, b in keep:
    fa, fb = f(a), f(b)
    if segs and fa <= round(segs[-1]["src_out"] * FPS): fa = round(segs[-1]["src_out"] * FPS)
    if fb <= fa: continue
    segs.append({"src_in": fa / FPS, "src_out": fb / FPS, "out_in": o / FPS, "removido_antes": 0}); o += fb - fa
for k in range(1, len(segs)):
    segs[k]["removido_antes"] = round(segs[k]["src_in"] - segs[k - 1]["src_out"], 3)
dur = o / FPS

Pal = json.load(open(os.path.join(P, "bruto", "palavras.json"), encoding="utf-8"))
def mpn(t):
    for s in segs:
        if t < s["src_out"]: return round(s["out_in"] + max(0, t - s["src_in"]), 3)
    return round(dur, 3)
pular = set(cfg.get("pular_palavras", []))
W = []
for k, (s, e, tx) in enumerate(Pal):
    if k in pular or any(s >= ra - 0.1 and e <= rb + 0.1 for ra, rb in RETAKES): continue
    W.append({"i": k, "w": tx.strip(), "t": mpn(s), "e": mpn(e)})

fc = []; vl = []; al = []
for k, s in enumerate(segs):
    pre = max(0, min(PRE, s["src_in"] - segs[k - 1]["src_out"])) if k else 0
    pos = max(0, min(CAUDA, (segs[k + 1]["src_in"] - s["src_out"]) if k + 1 < len(segs) else CAUDA))
    a0, a1 = s["src_in"] - pre, s["src_out"] + pos
    fi, fo = max(0.01, pre), max(0.012, pos)
    s["audio_in"], s["audio_out"] = round(a0, 4), round(a1, 4)
    fc.append("[0:v]trim=%.5f:%.5f,setpts=PTS-STARTPTS[v%d]" % (s['src_in'], s['src_out'], k))
    fc.append("[0:a]atrim=%.5f:%.5f,asetpts=PTS-STARTPTS,afade=t=in:d=%.3f,afade=t=out:st=%.5f:d=%.3f,adelay=%d:all=1[a%d]" % (a0, a1, fi, a1 - a0 - fo, fo, round((s["out_in"] - pre) * 1000), k))
    vl.append("[v%d]" % k); al.append("[a%d]" % k)
fc.append("".join(vl) + "concat=n=%d:v=1:a=0[vc];[vc]crop=%d:%d:%d:%d,scale=1080:%d:flags=lanczos,fps=%d[vo]" % (len(segs), cw, ch, cx, cy, FH, FPS))
fc.append("".join(al) + "amix=inputs=%d:normalize=0:dropout_transition=0,atrim=0:%.5f[ac]" % (len(segs), dur))
json.dump({"fps": FPS, "dur": dur, "faixa_h": FH, "segs": segs, "words": W}, open(os.path.join(P, "bruto", "mapa_tempos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
fcp = os.path.join(P, "bruto", "fc.txt"); open(fcp, "w").write(";\n".join(fc))
base = os.path.join(P, "hf", "assets", "base.mp4"); os.makedirs(os.path.dirname(base), exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-/filter_complex", fcp, "-map", "[vo]", "-map", "[ac]",
                "-c:v", "libx264", "-crf", "15", "-preset", "medium", "-g", "15", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", base], check=True)

# conferência: pausas que sobraram no vídeo cortado
b16 = os.path.join(P, "bruto", "base16.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", base, "-vn", "-ac", "1", "-ar", "16000", b16], check=True)
fl = falas(ler(b16), 60)
g = [(round(a[1], 2), round(b[0] - a[1], 2)) for a, b in zip(fl, fl[1:])]
bruto_dur = len(ler(a16)) / 16000
print("Duração: %.1f s -> %.1f s | %d trechos | faixa 1080x%d" % (bruto_dur, dur, len(segs), FH))
print("Emendas (tempo na edição, segundos removidos):", [(round(s["out_in"], 2), s["removido_antes"]) for s in segs[1:]])
print("Pausas que sobraram: %d | maior %.2f s | acima de 0,2 s: %s" % (len(g), max([p[1] for p in g] or [0]), [p for p in g if p[1] > 0.2]))
print("\nPalavras (índice:palavra@tempo na edição):")
print(" ".join("%d:%s@%.2f" % (k, w["w"], w["t"]) for k, w in enumerate(W)))
print("\nEscreva o plano.py com esses índices e rode: python gen.py --projeto", P)
