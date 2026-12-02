# Faixa de trilha + efeitos (assets/som.wav) a partir de dados/sfx.json.  Uso: python mix.py <proj> <musica> [dados]
# Rode depois do plano. A voz fica no corte.mp4; aqui entram so a musica e os efeitos.
import sys, os, json, subprocess, numpy as np, wave
proj, MUSICA = sys.argv[1], sys.argv[2]
dados = sys.argv[3] if len(sys.argv) > 3 else os.path.join(proj, "dados")
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "sfx") + os.sep
SR = 48000
DUR = json.load(open(os.path.join(dados, "corte.json")))["dur"]
ALVO_MUSICA = -32.0        # LUFS da trilha no mix: ~16 dB abaixo de uma voz em -16 LUFS
G = {"pop_soft": -15, "pop": -13, "whoosh": -12, "typing": -7, "ding": -11}      # dB sobre cada arquivo, para voz em ~-16 LUFS
FILES = {"pop_soft": ["pop_soft.mp3"], "pop": ["pop.mp3"], "whoosh": ["whoosh1.wav", "whoosh2.wav"],
         "typing": ["typing.wav", "typing2.wav", "typing3.wav"], "ding": ["ding.mp3"]}

def load(p, t=None):
    cmd = ["ffmpeg", "-v", "error", "-i", p] + (["-t", str(t)] if t else []) + ["-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, np.float32).reshape(-1, 2).copy()

cache = {}
def get(f):
    if f not in cache: cache[f] = load(K + f)
    return cache[f]

out = np.zeros((int(DUR * SR), 2), np.float32)
def put(x, t, db):
    i = int(max(t, 0) * SR); x = x[: len(out) - i]
    out[i:i + len(x)] += x * 10 ** (db / 20)

cnt = {}
for t, kind, d in json.load(open(os.path.join(dados, "sfx.json"))):
    k = cnt.get(kind, 0); cnt[kind] = k + 1
    x = get(FILES[kind][k % len(FILES[kind])])
    if kind == "typing":                                   # teclado em loop durante toda a digitacao
        n = int(max(d, 0.25) * SR); x = np.tile(x, (n // len(x) + 1, 1))[:n].copy()
        f = int(0.03 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]
        put(x, t, G[kind])
    elif kind == "whoosh":
        put(x, t - 0.05, G[kind])                          # whoosh comeca 0,05 s antes da entrada
    else:
        put(x, t, G[kind])

lu = subprocess.run(["ffmpeg", "-t", str(DUR), "-i", MUSICA, "-af", "loudnorm=print_format=json", "-f", "null", "-"],
                    capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
import re
lufs = float(re.search(r'"input_i"\s*:\s*"(-?[\d.]+)"', lu).group(1)); g = ALVO_MUSICA - lufs
m = load(MUSICA, DUR)
while len(m) < len(out): m = np.concatenate([m, m])
m = m[: len(out)]
f = int(1.5 * SR); m[-f:] *= np.linspace(1, 0, f)[:, None]
out += m * 10 ** (g / 20)
out = np.clip(out, -0.98, 0.98)
w = wave.open(os.path.join(proj, "assets", "som.wav"), "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close()
print(f"som.wav | musica {lufs:.1f} LUFS -> ganho {g:+.1f} dB | efeitos:", cnt)
