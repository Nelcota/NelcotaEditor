# Prepara um projeto do estilo "legenda dinâmica".
#   python iniciar.py --checar                         -> confere o que precisa estar instalado
#   python iniciar.py --projeto <pasta> --bruto <video> -> cria <pasta>/hf (HyperFrames vertical), copia fontes, extrai o áudio e grava config.json
# Não altera o bruto. Validado em Windows 11, Python 3.13, ffmpeg 7+, hyperframes 0.9.70.
import argparse, collections, json, os, re, shutil, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

REG = ["Helvetica.ttf", "Helvetica.otf", "HelveticaNeue.ttf", "HelveticaNeue.otf", "HelveticaNeue-Regular.otf"]
BOLD = ["HelveticaNeueBold.otf", "HelveticaNeue-Bold.otf", "HelveticaNeueBold.ttf", "Helvetica-Bold.ttf", "HelveticaBold.ttf"]

def pastas_de_fontes():
    h = os.path.expanduser("~")
    c = [os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "Windows", "Fonts"),
         os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts"),
         os.path.join(h, "Library", "Fonts"), "/Library/Fonts", "/System/Library/Fonts",
         os.path.join(h, ".fonts"), os.path.join(h, ".local", "share", "fonts"), "/usr/share/fonts"]
    return [p for p in c if p and os.path.isdir(p)]

def achar(nomes):
    # respeita a ordem de preferência da lista (o primeiro nome é o da referência)
    achados = {}
    alvo = {n.lower() for n in nomes}
    for d in pastas_de_fontes():
        for raiz, _, arqs in os.walk(d):
            for a in arqs:
                if a.lower() in alvo: achados.setdefault(a.lower(), os.path.join(raiz, a))
    for n in nomes:
        if n.lower() in achados: return achados[n.lower()]
    return None

def tem(cmd):
    try:
        return subprocess.run(cmd, capture_output=True, shell=isinstance(cmd, str), timeout=120).returncode == 0
    except Exception:
        return False

def checar():
    ok = True
    for nome, cmd in (("ffmpeg", ["ffmpeg", "-version"]), ("ffprobe", ["ffprobe", "-version"]), ("npx hyperframes", "npx --yes hyperframes --version")):
        r = tem(cmd); ok &= r; print(("ok   " if r else "FALTA"), nome)
    for mod in ("numpy", "faster_whisper"):
        try: __import__(mod); print("ok   ", mod)
        except ImportError: ok = False; print("FALTA", mod, "->  python -m pip install", mod.replace("_", "-"))
    fr_, fb = achar(REG), achar(BOLD)
    print(("ok   " if fr_ else "AVISO"), "Helvetica Regular:", fr_ or "não encontrada (o texto sairá em Inter)")
    print(("ok   " if fb else "AVISO"), "Helvetica Neue Bold:", fb or "não encontrada (o negrito sairá em Inter)")
    return ok

ap = argparse.ArgumentParser()
ap.add_argument("--checar", action="store_true"); ap.add_argument("--projeto"); ap.add_argument("--bruto")
A = ap.parse_args()
if A.checar:
    sys.exit(0 if checar() else 1)
if not (A.projeto and A.bruto): ap.error("use --projeto <pasta> --bruto <video>, ou --checar")

P = os.path.abspath(A.projeto); SRC = os.path.abspath(A.bruto)
if not os.path.isfile(SRC): sys.exit("Bruto não encontrado: " + SRC)
os.makedirs(os.path.join(P, "bruto"), exist_ok=True)

if not os.path.isfile(os.path.join(P, "hf", "index.html")):
    r = subprocess.run("npx --yes hyperframes init hf --example blank --resolution portrait --non-interactive --skip-skills --skill hyperframes", cwd=P, shell=True)
    if r.returncode: sys.exit("Falhou ao criar o projeto HyperFrames (npx hyperframes init).")
os.makedirs(os.path.join(P, "hf", "assets", "fonts"), exist_ok=True)
os.makedirs(os.path.join(P, "hf", "compositions"), exist_ok=True)

fontes = {}
for chave, nomes in (("fonte_regular", REG), ("fonte_negrito", BOLD)):
    f = achar(nomes)
    if f:
        shutil.copy2(f, os.path.join(P, "hf", "assets", "fonts", os.path.basename(f)))
        fontes[chave] = "assets/fonts/" + os.path.basename(f)
    else:
        fontes[chave] = None
        print("AVISO:", chave, "não encontrada; o texto usará Inter. Diga isso à pessoa.")

subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-vn", "-ac", "1", "-ar", "16000", os.path.join(P, "bruto", "a16.wav")], check=True)

pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,avg_frame_rate:format=duration", "-of", "json", SRC], capture_output=True, text=True).stdout)
W_, H_ = pr["streams"][0]["width"], pr["streams"][0]["height"]
cd = subprocess.run(["ffmpeg", "-hide_banner", "-i", SRC, "-vf", "cropdetect=24:2:0", "-t", "20", "-f", "null", "-"], capture_output=True, text=True, errors="replace").stderr
cs = collections.Counter(re.findall(r"crop=(\d+):(\d+):(\d+):(\d+)", cd)).most_common(1)
faixa = [int(v) for v in cs[0][0]] if cs else [W_, H_, 0, 0]
nota = "faixa detectada no bruto (ele já vem com pretos)"
if faixa[1] > faixa[0]:   # bruto em quadro cheio: propõe uma faixa 16:9 centrada; ajuste o y para enquadrar o rosto
    h = int(W_ * 9 / 16) // 2 * 2
    faixa = [W_, h, 0, (H_ - h) // 2 // 2 * 2]
    nota = "bruto sem pretos: faixa 16:9 centrada proposta; ajuste x/y/altura para enquadrar a pessoa"

cfg_path = os.path.join(P, "config.json")
cfg = json.load(open(cfg_path, encoding="utf-8")) if os.path.isfile(cfg_path) else {}
base = {
    "bruto": SRC,
    "faixa": faixa,              # recorte no bruto: [largura, altura, x, y] em pixels do bruto
    "retakes": [],               # repetições de fala a remover: [[inicio, fim], ...] em segundos do bruto
    "protege": [],               # trechos de fala baixa que o detector pode perder: [[inicio, fim], ...]
    "pular_palavras": [],        # índices de palavras.json a ignorar, além das que caem em retakes
    "origem_zoom": "62% 30%",    # ponto do rosto dentro da faixa (x% y%), fixo nos saltos de enquadramento
    "sombra": True,              # sombra suave no texto; desligue em imagem escura
    "lado_alto": "esquerda",     # lado livre do quadro para o bloco do alto: "esquerda" ou "direita"
    "cortes_extras": "auto",     # "auto" ou lista de índices de palavra onde entra um salto extra
    "musica": None,              # {"arquivo": "assets/musica.mp3", "inicio": 8, "volume": 0.06}
}
base.update(fontes)
for k, v in base.items(): cfg.setdefault(k, v)
json.dump(cfg, open(cfg_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("Projeto em", P)
print("Bruto: %dx%d, %.1f s, %s fps" % (W_, H_, float(pr["format"]["duration"]), pr["streams"][0]["avg_frame_rate"]))
print("Faixa:", faixa, "-", nota)
print("Próximo passo: python transcrever.py --projeto", P)
