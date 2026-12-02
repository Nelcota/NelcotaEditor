# Transcricao com tempo por palavra (faster-whisper).  Uso: python transcrever.py <video|audio> <saida.json> [pt]
# Tenta a placa de video (large-v3); sem GPU cai para CPU (medium, lento: ~3x a duracao).
# Saida: [[inicio, fim, "palavra"], ...].  Os tempos do Whisper adiantam/atrasam ate ~0,3 s: servem para
# achar as tomadas e sincronizar textos, NAO para decidir o ponto exato do corte (isso e pela energia, no cortar.py).
import sys, json, os, subprocess, numpy as np
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
try:
    import torch                                   # as DLLs de CUDA do torch servem ao faster-whisper no Windows
    os.environ["PATH"] = os.path.join(os.path.dirname(torch.__file__), "lib") + os.pathsep + os.environ["PATH"]
except Exception:
    pass
from faster_whisper import WhisperModel
src, out = sys.argv[1], sys.argv[2]
lang = sys.argv[3] if len(sys.argv) > 3 else "pt"
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)

def roda(m):
    segs, _ = m.transcribe(a, language=lang, word_timestamps=True, beam_size=5, vad_filter=True, condition_on_previous_text=False)
    return [(round(w.start, 2), round(w.end, 2), w.word.strip()) for s in segs for w in s.words]

try:
    W = roda(WhisperModel("large-v3", device="cuda", compute_type="float16")); print("GPU large-v3")
except Exception as e:
    print("sem GPU (", str(e)[:80], ") -> CPU medium")
    W = roda(WhisperModel("medium", device="cpu", compute_type="int8"))
json.dump(W, open(out, "w", encoding="utf-8"), ensure_ascii=False)
linha, ant = [], None
for s, e, w in W:                                   # imprime a fala quebrada por pausas, para escolher tomadas
    if ant is not None and s - ant > 0.45:
        print(" ".join(linha)); linha = []
    if not linha: linha.append(f"[{s:.2f}]")
    linha.append(w); ant = e
print(" ".join(linha)); print(len(W), "palavras")
