# REC-05 — aplica uma música do banco da skill conforme o clima do vídeo.
#   python musica.py --listar
#   python musica.py --projeto <pasta> --clima motivacional|divertido|suspense|historia|rapido [--faixa <id>] [--abaixo 17]
# Escolhe a primeira faixa do clima cujo trecho cheio cobre o vídeo inteiro, copia para hf/assets/musica.mp3,
# calcula o volume (voz medida no base.mp4 menos 17 LU) e grava "musica" e "clima" em config.json.
# O clima é decisão de quem edita, depois de ler a transcrição (references/musicas.md). O script mede; não escuta.
import argparse, json, os, re, shutil, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

AQUI = os.path.dirname(os.path.abspath(__file__))
BANCO = os.path.join(AQUI, "..", "assets", "musicas")
CAT = json.load(open(os.path.join(BANCO, "catalogo.json"), encoding="utf-8"))

ap = argparse.ArgumentParser()
ap.add_argument("--listar", action="store_true"); ap.add_argument("--projeto"); ap.add_argument("--clima")
ap.add_argument("--faixa"); ap.add_argument("--abaixo", type=float, default=17)
A = ap.parse_args()

if A.listar or not A.projeto:
    for clima, fs in CAT["climas"].items():
        print(clima)
        for f in fs:
            print("  %-26s %s - %s | trecho cheio %d s | %s%s" % (f["id"], f["titulo"], f["autor"], f["fim"] - f["inicio"], f["energia"], " | pede crédito" if f.get("credito") else ""))
    sys.exit(0)
if A.clima not in CAT["climas"]: sys.exit("Clima desconhecido. Use um de: " + ", ".join(CAT["climas"]))

P = os.path.abspath(A.projeto)
dur = json.load(open(os.path.join(P, "bruto", "mapa_tempos.json"), encoding="utf-8"))["dur"]
candidatas = list(CAT["climas"][A.clima])
if A.faixa:
    todas = [f for fs in CAT["climas"].values() for f in fs]
    candidatas = [f for f in todas if f["id"] == A.faixa]
    if not candidatas: sys.exit("Faixa desconhecida: " + A.faixa)
esc = next((f for f in candidatas if f["fim"] - f["inicio"] >= dur), None)
aviso = ""
if not esc and not A.faixa:
    for outro in CAT.get("reserva", {}).get(A.clima, []):
        esc = next((f for f in CAT["climas"][outro] if f["fim"] - f["inicio"] >= dur), None)
        if esc:
            aviso = "Nenhuma faixa de '%s' cobre %.0f s; usei uma de '%s'. Diga isso à pessoa." % (A.clima, dur, outro); break
if not esc:
    esc = max(candidatas, key=lambda f: f["fim"] - f["inicio"])
    aviso = "A faixa tem só %d s de trecho cheio e o vídeo tem %.0f s: a música vai acabar antes. Escolha outra ou avise a pessoa." % (esc["fim"] - esc["inicio"], dur)

voz = os.path.join(P, "hf", "assets", "base.mp4")
e = subprocess.run(["ffmpeg", "-hide_banner", "-i", voz, "-af", "loudnorm=print_format=summary", "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr
lv = float(re.search(r"Input Integrated:\s+(-?[\d.]+)", e).group(1))
vol = round(10 ** ((lv - A.abaixo - esc["lufs"]) / 20), 3)
shutil.copy2(os.path.join(BANCO, esc["arquivo"]), os.path.join(P, "hf", "assets", "musica.mp3"))
cp = os.path.join(P, "config.json"); cfg = json.load(open(cp, encoding="utf-8"))
cfg["clima"] = A.clima
cfg["musica"] = {"arquivo": "assets/musica.mp3", "inicio": esc["inicio"], "volume": vol, "titulo": "%s - %s" % (esc["titulo"], esc["autor"])}
if esc.get("credito"): cfg["musica"]["credito"] = esc["credito"]
json.dump(cfg, open(cp, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("Clima: %s | música: %s - %s | a partir de %d s | volume %.3f (voz %.1f LUFS, música %.1f LUFS, %g LU abaixo)" % (A.clima, esc["titulo"], esc["autor"], esc["inicio"], vol, lv, esc["lufs"], A.abaixo))
if esc.get("credito"): print("CRÉDITO OBRIGATÓRIO na descrição do vídeo:", esc["credito"])
if aviso: print("AVISO:", aviso)
print("Agora: python gen.py --projeto", P)
