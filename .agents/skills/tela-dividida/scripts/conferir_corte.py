# Confere o vídeo já cortado: procura trechos COM som de fala que a transcrição não reconheceu.
# É assim que aparecem repetições e recomeços de frase que a transcrição do bruto esconde
# ("e eu vou te provar que... e eu vou te provar que uma narrativa").
# Uso: python -I -X utf8 conferir_corte.py --projeto <pasta> [--palavras corte_palavras.json]
# Saída: o texto por frase e uma lista de VÃOS. Vão com voz acima de ~50% é quase sempre repetição: ouvir/transcrever
# só aquele pedaço do bruto (coluna "bruto") em velocidade 0,8x e ajustar o trecho no projeto.json.
import argparse, json, os, subprocess
import numpy as np

ap = argparse.ArgumentParser(); ap.add_argument('--projeto', required=True); ap.add_argument('--palavras', default='corte_palavras.json')
A = ap.parse_args(); BASE = os.path.abspath(A.projeto)
C = json.load(open(os.path.join(BASE, 'projeto.json'), encoding='utf8'))
VIDEO = os.path.join(BASE, 'hf', 'assets', C.get('video_apresentador', 'apresentador.mp4'))
def palavras(p):                                 # aceita [[início, fim, "palavra"]] ou [{"text","start","end"}]
    d = json.load(open(p, encoding='utf8'))
    d = d.get('words', d) if isinstance(d, dict) else d
    return [(w['start'], w['end'], w.get('text') or w.get('word')) if isinstance(w, dict) else (w[0], w[1], w[2]) for w in d]
W = palavras(os.path.join(BASE, A.palavras)); P = json.load(open(os.path.join(BASE, 'pedacos.json')))
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VIDEO, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
a = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
rms = np.sqrt(np.convolve(a ** 2, np.ones(400) / 400, 'same')[::160] + 1e-12); db = 20 * np.log10(rms); voz = db > np.percentile(db, 95) - 30
def no_bruto(t):
    for m in P['pedacos']:
        d = m['saida'] - m['entrada']
        if m['na_linha'] <= t <= m['na_linha'] + d + 1e-6: return round(m['entrada'] + t - m['na_linha'], 2)
for k, f in enumerate(P['frases']):
    print(f"{k:2d} {f['inicio']:6.2f}-{f['fim']:6.2f}  " + ' '.join(x for s, e, x in W if f['inicio'] - 0.05 <= s < f['fim'] - 0.05))
suspeitos = 0
for k in range(len(W) - 1):
    s, e, x = W[k]; ec = min(e, s + 0.07 * len(x) + 0.25); ns = W[k + 1][0]
    if ns - ec > 0.30:
        v = float(voz[int(ec * 100):int(ns * 100)].mean())
        marca = 'REPETIÇÃO PROVÁVEL' if v > 0.5 else 'pausa'
        if v > 0.5: suspeitos += 1
        print(f'VÃO depois de "{x}" {ec:.2f} -> "{W[k + 1][2]}" {ns:.2f} | {ns - ec:.2f} s | voz {v:.0%} | bruto {no_bruto(ec)}–{no_bruto(ns)} | {marca}')
print('vãos com fala não reconhecida:', suspeitos)
