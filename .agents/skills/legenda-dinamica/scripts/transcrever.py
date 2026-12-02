# Transcreve o bruto com tempo por palavra (faster-whisper, CPU, int8).
#   python transcrever.py --projeto <pasta> [--lang pt] [--modelo medium]
# Grava <pasta>/bruto/palavras.json = [[inicio, fim, "palavra"], ...] no tempo do BRUTO.
# Os tempos de palavra esticam para dentro das pausas: servem para o texto, não para decidir cortes.
import argparse, json, os, sys, wave
import numpy as np
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ap = argparse.ArgumentParser()
ap.add_argument("--projeto", required=True); ap.add_argument("--lang", default="pt"); ap.add_argument("--modelo", default="medium")
A = ap.parse_args()
P = os.path.abspath(A.projeto)
try:
    from faster_whisper import WhisperModel
except ImportError:
    sys.exit("Falta o faster-whisper. Rode:  python -m pip install faster-whisper")

w = wave.open(os.path.join(P, "bruto", "a16.wav"))
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
m = WhisperModel(A.modelo, device="cpu", compute_type="int8")
segs, _ = m.transcribe(x, language=A.lang, word_timestamps=True, beam_size=5, vad_filter=True)
W = [[round(wd.start, 2), round(wd.end, 2), wd.word.strip()] for s in segs for wd in s.words]
json.dump(W, open(os.path.join(P, "bruto", "palavras.json"), "w", encoding="utf-8"), ensure_ascii=False)
print(len(W), "palavras")
print(" ".join("%d:%s[%.2f]" % (k, t, s) for k, (s, e, t) in enumerate(W)))
print("\nLeia tudo e marque em config.json as repetições de fala (retakes). Depois: python cortar.py --projeto", P)
