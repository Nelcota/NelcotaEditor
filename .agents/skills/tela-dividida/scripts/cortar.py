# Corta o bruto: fica só com os trechos escolhidos (a tomada final de cada frase) e tira as pausas.
# Gera <projeto>/hf/assets/apresentador.mp4 e <projeto>/pedacos.json.
# Uso: python -I -X utf8 cortar.py --projeto <pasta do projeto> [--so-plano]
#   --so-plano: só calcula e grava pedacos.json, sem encodar o vídeo.
# Lê <projeto>/projeto.json (ver references/receitas.md, seção "projeto.json").
import argparse, json, os, subprocess
import numpy as np

ap = argparse.ArgumentParser(); ap.add_argument('--projeto', required=True); ap.add_argument('--so-plano', action='store_true')
A = ap.parse_args(); BASE = os.path.abspath(A.projeto)
C = json.load(open(os.path.join(BASE, 'projeto.json'), encoding='utf8'))
FPS = C.get('fps', 30)
def caminho(p): return p if os.path.isabs(p) else os.path.join(BASE, p)
BRUTO = caminho(C['bruto'])                      # cópia 1080x1920 do bruto (ver SKILL.md, passo 1)
R = C['trechos']                                 # [[início, fim, encaixar], ...] em segundos do bruto
SEM_CORTE = set(C.get('sem_corte', []))          # trechos em que a pausa interna fica (ex.: espera de uma piada)
JUNTA = set(C.get('junta', []))                  # trechos que continuam a frase anterior
PAUSA_MAX = C.get('pausa_max', 0.28)             # pausa interna maior que isso é cortada
def q(x): return round(x * FPS) / FPS

raw = os.path.join(BASE, 'bruto_16k.raw')
if not os.path.exists(raw):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', BRUTO, '-ac', '1', '-ar', '16000', '-f', 's16le', raw], check=True)
a = np.fromfile(raw, dtype=np.int16).astype(np.float32) / 32768
rms = np.sqrt(np.convolve(a ** 2, np.ones(400) / 400, 'same')[::160] + 1e-12); db = 20 * np.log10(rms)
voz = db > np.percentile(db, 95) - 30            # fala = até 30 dB abaixo do nível alto
def encaixar(t, jan=0.18):                       # ponto de menor som perto de t (início de um recomeço de frase)
    i0, i1 = int((t - jan) * 100), int((t + jan) * 100)
    return (i0 + int(np.argmin(db[i0:i1]))) / 100

segs = []
for ri, tr in enumerate(R):
    t0, t1, enc = tr[0], tr[1], bool(tr[2]) if len(tr) > 2 else False
    if enc: t0 = encaixar(t0)
    ant = 0.02 if enc else 0.10
    if ri in SEM_CORTE: segs.append((ri, q(t0 - 0.08), q(t1))); continue
    i0, i1 = int((t0 - ant) * 100), int((t1 + 0.18) * 100)
    v = voz[i0:i1]; chunks = []; st = None
    for k, on in enumerate(v):
        if on and st is None: st = k
        if (not on or k == len(v) - 1) and st is not None: chunks.append([st, k]); st = None
    m = []
    for c in chunks:
        if m and c[0] - m[-1][1] < PAUSA_MAX * 100: m[-1][1] = c[1]
        else: m.append(c)
    for c in [c for c in m if c[1] - c[0] >= 6]:
        segs.append((ri, q(max(t0 - ant, (i0 + c[0]) / 100 - 0.07)), q(min(t1 + 0.18, (i0 + c[1]) / 100 + 0.10))))
for k in range(1, len(segs)):
    if segs[k][1] < segs[k - 1][2]: segs[k] = (segs[k][0], segs[k - 1][2], segs[k][2])
segs = [s for s in segs if s[2] - s[1] >= 2 / FPS]

out = 0.0; ped = []
for ri, i, o in segs:
    ped.append(dict(trecho=ri, entrada=i, saida=o, na_linha=round(out, 4))); out = round(out + o - i, 6)
frases = []                                      # frase = grupo de trechos; é a unidade de b-roll e de recorte
for ri in range(len(R)):
    ps = [p for p in ped if p['trecho'] == ri]
    if not ps: continue
    ini, fim = ps[0]['na_linha'], ps[-1]['na_linha'] + ps[-1]['saida'] - ps[-1]['entrada']
    if ri in JUNTA and frases: frases[-1]['fim'] = round(fim, 4); frases[-1]['trechos'].append(ri)
    else: frases.append(dict(inicio=round(ini, 4), fim=round(fim, 4), trechos=[ri], fonte=R[ri][0]))
json.dump(dict(total=q(out), pedacos=ped, frases=frases), open(os.path.join(BASE, 'pedacos.json'), 'w'), indent=1)
print('total', q(out), '| pedaços', len(ped), '| frases', len(frases))

if not A.so_plano:
    fc = []; lab = ''
    for k, p in enumerate(ped):
        i, o = p['entrada'], p['saida']
        fc.append(f'[0:v]trim={i:.4f}:{o:.4f},setpts=PTS-STARTPTS[v{k}];[0:a]atrim={i:.4f}:{o:.4f},asetpts=PTS-STARTPTS,'
                  f'afade=t=in:d=0.012,afade=t=out:st={o - i - 0.012:.4f}:d=0.012[a{k}]')
        lab += f'[v{k}][a{k}]'
    fc.append(f'{lab}concat=n={len(ped)}:v=1:a=1[v][a0];[a0]loudnorm=I=-14:TP=-1.5:LRA=11[a]')
    grafo = os.path.join(BASE, 'corte.txt'); open(grafo, 'w').write(';\n'.join(fc))
    os.makedirs(os.path.join(BASE, 'hf', 'assets'), exist_ok=True)
    enc = C.get('encoder', ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', BRUTO, '-/filter_complex', grafo, '-map', '[v]', '-map', '[a]', '-r', str(FPS),
                    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'] + enc + ['-g', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
                    os.path.join(BASE, 'hf', 'assets', C.get('video_apresentador', 'apresentador.mp4'))], check=True)
    print('gravado o corte em hf/assets — agora transcreva esse arquivo e rode conferir_corte.py')
