# REC-05 — sugere o volume da música para ficar ~17 LU abaixo da voz e mostra onde a faixa ganha corpo.
#   python volume_musica.py --projeto <pasta> [--musica hf/assets/musica.mp3] [--abaixo 17]
# Mede, não escuta: confirme com a pessoa que a faixa não tem voz e que o volume agrada.
import argparse, os, re, subprocess, sys
import numpy as np
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ap = argparse.ArgumentParser()
ap.add_argument("--projeto", required=True); ap.add_argument("--musica"); ap.add_argument("--abaixo", type=float, default=17)
A = ap.parse_args()
P = os.path.abspath(A.projeto)
voz = os.path.join(P, "hf", "assets", "base.mp4")
mus = os.path.abspath(A.musica) if A.musica else os.path.join(P, "hf", "assets", "musica.mp3")
for f in (voz, mus):
    if not os.path.isfile(f): sys.exit("Não encontrei " + f)

def lufs(f):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-af", "loudnorm=print_format=summary", "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr
    return float(re.search(r"Input Integrated:\s+(-?[\d.]+)", e).group(1))

lv, lm = lufs(voz), lufs(mus)
vol = 10 ** ((lv - A.abaixo - lm) / 20)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", mus, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], capture_output=True).stdout
x = np.frombuffer(raw, dtype=np.int16).astype(float) / 32768
n = len(x) // 16000
env = [20 * np.log10(np.sqrt((x[i * 16000:(i + 1) * 16000] ** 2).mean()) + 1e-9) for i in range(n)]
cheio = float(np.percentile(env, 75)) if env else 0
ini = next((i * 2 for i, v in enumerate(env) if v >= cheio - 4), 0)
print("Voz: %.1f LUFS | música: %.1f LUFS | duração da música: %.0f s" % (lv, lm, len(x) / 8000))
print("Energia da música a cada 2 s (dB):", " ".join("%.0f" % v for v in env[:45]))
print('Sugestão para config.json ->  "musica": {"arquivo": "assets/musica.mp3", "inicio": %d, "volume": %.3f}' % (ini, vol))
