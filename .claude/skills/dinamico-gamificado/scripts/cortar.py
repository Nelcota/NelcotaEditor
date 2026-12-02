"""Corta os takes bons do bruto, tira os respiros e emenda os takes quase colados
(L-cut ou J-cut), SEM comer palavra, numa base 1080x1920 a 30 fps.

Uso:
    python cortar.py <bruto> <saida.mp4> <trechos.json> [--respiros 0.25] [--antes 0.05]
                     [--depois 0.06] [--cauda 0.35] [--sobrepor 0.1] [--emenda l|j] [--ruido -32]
                     [--velocidade 1]

trechos.json é uma lista [["A", inicio_s, fim_s], ...] em tempos do bruto, na ordem final.
Um quarto campo "pb" grava o trecho em preto e branco com voz de telefone: ["A", inicio_s, fim_s, "pb"].
A saida deve ser <proj>/assets/corte.mp4: o script grava tambem <proj>/dados/corte.json (mapa para o motor)
e confere o total de quadros (emenda exata por quadro e por amostra de audio).
Cada item é um take (ou a fala de uma pessoa dentro do take).

Como o script protege as palavras
  - O fim de uma palavra costuma ser baixo (um "sse", um "s", uma vogal que morre). Por
    isso o silêncio é medido contra o ruído de fundo DO PRÓPRIO TRECHO, e não só por um
    volume fixo: só conta como silêncio o que está perto do fundo.
  - Depois que a voz baixa, o script segue a CAUDA da palavra até o som morrer de
    verdade (ficar no nível do ruído de fundo), por até --cauda segundos. O corte só
    vem depois da cauda, mais --depois segundos. Antes de cada fala sobra --antes.
  - A sobreposição entre um take e o seguinte (--sobrepor) acontece só dentro dessas
    folgas de silêncio. Uma voz nunca fica por cima de uma palavra da outra. Se não há
    folga suficiente, o script reduz a sobreposição sozinho (até virar corte reto).
  - O script nunca corta além do que você marcou no trechos.json. Por isso marque o fim
    de cada trecho com sobra (uns 0,4 s depois da última palavra): se o trecho acaba
    antes de o som morrer, o relatório avisa com ATENÇÃO.
  - No fim ele imprime um relatório de cada emenda. Confira-o e transcreva a base de novo.

Opções
  --respiros S   tira todo silêncio maior que S segundos dentro de cada trecho. 0 = não tira.
  --antes S      silêncio que sobra antes de cada fala (padrão 0,05 s).
  --depois S     silêncio que sobra depois do fim da cauda de cada fala (padrão 0,06 s).
  --cauda S      até quanto tempo o script segue o fim baixo de uma palavra (padrão 0,35 s).
  --manter-pontas  não mexe no começo e no fim de cada trecho.
  --sobrepor S   máximo que o áudio de um trecho pode ficar por cima do seguinte (padrão 0,1 s).
  --emenda l|j   onde a IMAGEM corta dentro da sobreposição:
                 l (padrão, L-cut): a imagem troca quando o áudio novo começa;
                 j (J-cut): a imagem só troca quando o áudio anterior acaba.
  --ruido DB     teto do que pode contar como silêncio (padrão -32 dB). O script usa o
                 menor entre esse valor e "ruído de fundo do trecho + 8 dB".
  --velocidade V opcional: acelera vídeo e áudio (ex.: 1.1). Só se a pessoa pedir.

Grava <saida>_mapa.json (bruto -> edição). "ed_ini"/"ed_fim" = onde o ÁUDIO de cada pedaço
começa e acaba; "imagem_ini" = onde a imagem do trecho entra.
Precisa de ffmpeg no PATH. Bruto horizontal: recorte para 9:16 antes ou ajuste o filtro.
"""
import argparse
import array
import json
import math
import subprocess

FPS = 30
JAN = 0.01  # janela de medição de volume, em segundos
TAXA = 16000


def niveis(bruto, a, b):
    """Volume (dB) do trecho [a, b] do bruto, em janelas de 10 ms."""
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{a}", "-to", f"{b}", "-i", bruto, "-vn",
         "-ac", "1", "-ar", str(TAXA), "-f", "s16le", "-"], capture_output=True).stdout
    x = array.array("h")
    x.frombytes(raw[: len(raw) // 2 * 2])
    n = int(TAXA * JAN)
    out = []
    for i in range(0, len(x) - n + 1, n):
        w = x[i:i + n]
        out.append(20 * math.log10(math.sqrt(sum(v * v for v in w) / n) / 32768 + 1e-9))
    return out


def silencios(db, limiar, minimo=0.08):
    """Trechos de silêncio (inicio, fim) em segundos relativos, com pelo menos `minimo`."""
    runs, ini = [], None
    for i, v in enumerate(db + [0.0]):
        if v < limiar and i < len(db):
            if ini is None:
                ini = i
        elif ini is not None:
            if (i - ini) * JAN >= minimo:
                runs.append((ini * JAN, i * JAN))
            ini = None
    return runs


def fundo_do_trecho(db):
    """Ruído de fundo: o 0,1 s mais quieto do trecho (média em dB)."""
    n = int(0.1 / JAN)
    if len(db) <= n:
        return min(db)
    soma = sum(db[:n])
    menor = soma
    for i in range(n, len(db)):
        soma += db[i] - db[i - n]
        menor = min(menor, soma)
    return menor / n


def fim_da_cauda(db, i_ini, i_fim, limiar_cauda, maximo):
    """A partir do ponto em que a voz ficou baixa (i_ini), acha onde o som realmente morre.

    O fim de uma palavra continua soando baixo por um tempo (o "sse" de "desse", a vogal
    que vai sumindo). A cauda vai até o som ficar perto do ruído de fundo por 40 ms
    seguidos, limitada a `maximo` segundos e ao fim do silêncio.
    """
    limite = min(i_fim, i_ini + int(maximo / JAN))
    i, quietos = i_ini, 0
    ultimo_som = i_ini
    while i < limite:
        if db[i] > limiar_cauda:
            quietos = 0
            ultimo_som = i + 1
        else:
            quietos += 1
            if quietos >= 4:
                break
        i += 1
    return ultimo_som


def pedacos_de_fala(bruto, a, b, o):
    """Devolve (pedaços, folga_ini, folga_fim, sem_sobra).

    pedaços: [(inicio, fim)] em tempos do bruto, sem respiros.
    folga_ini / folga_fim: silêncio de verdade que sobrou antes da primeira palavra e
    depois da CAUDA da última (é só dentro dele que a sobreposição entre takes acontece).
    sem_sobra: True se o trecho marcado acaba antes de o som da última palavra morrer.
    """
    db = niveis(bruto, a, b)
    if not db:
        return [(a, b)], 0.0, 0.0, False
    piso = sorted(db)[len(db) // 10]
    limiar = min(o.ruido, piso + 8)                       # abaixo disso a voz "baixou"
    limiar_cauda = min(limiar, fundo_do_trecho(db) + 12)   # abaixo disso o som morreu
    dur = len(db) * JAN
    ini, fim, folga_ini, folga_fim, sem_sobra, miolo = a, b, 0.0, 0.0, False, []
    runs = silencios(db, limiar)
    if not runs or runs[-1][1] < dur - 0.02:
        sem_sobra = True  # o trecho termina com a voz ainda alta
    for s_ini, s_fim in runs:
        no_comeco, no_fim = s_ini <= 0.02, s_fim >= dur - 0.02
        i_ini, i_fim = int(round(s_ini / JAN)), int(round(s_fim / JAN))
        cauda = fim_da_cauda(db, i_ini, i_fim, limiar_cauda, o.cauda) * JAN
        if no_comeco:
            if not o.manter_pontas:
                ini = max(a, a + s_fim - o.antes)
            folga_ini = a + s_fim - ini
        elif no_fim:
            if cauda >= s_fim - 0.02:
                sem_sobra = True  # o som ainda não tinha morrido quando o trecho acabou
            if not o.manter_pontas:
                fim = min(b, a + cauda + o.depois)
            folga_fim = max(0.0, fim - (a + cauda))
        elif o.respiros > 0 and s_fim - s_ini >= o.respiros:
            miolo.append((a + cauda, a + s_fim))
    partes, cursor = [], ini
    for c_ini, s_fim in miolo:
        corte_ini, corte_fim = c_ini + o.depois, s_fim - o.antes
        if corte_fim - corte_ini < 2 / FPS or corte_ini <= cursor or corte_fim >= fim:
            continue
        partes.append((cursor, corte_ini))
        cursor = corte_fim
    partes.append((cursor, fim))
    return [(x, y) for x, y in partes if y - x >= 2 / FPS], folga_ini, folga_fim, sem_sobra


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("bruto")
    ap.add_argument("saida")
    ap.add_argument("trechos")
    ap.add_argument("--respiros", type=float, default=0.25)
    ap.add_argument("--antes", type=float, default=0.05)
    ap.add_argument("--depois", type=float, default=0.06)
    ap.add_argument("--cauda", type=float, default=0.35)
    ap.add_argument("--manter-pontas", action="store_true")
    ap.add_argument("--sobrepor", type=float, default=0.1)
    ap.add_argument("--emenda", choices=["l", "j"], default="l")
    ap.add_argument("--ruido", type=float, default=-32)
    ap.add_argument("--velocidade", type=float, default=1.0)
    o = ap.parse_args()

    pedidos = json.load(open(o.trechos, encoding="utf-8"))
    sr = int(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate", "-of", "csv=p=0", o.bruto], capture_output=True, text=True).stdout.split()[0].strip(","))
    SPF = sr // FPS
    v = o.velocidade
    grupos, folgas = [], []
    PB = {p[0] for p in pedidos if len(p) > 3 and p[3] == "pb"}
    pedidos = [p[:3] for p in pedidos]
    for nome, a, b in pedidos:
        ps, f_ini, f_fim, sem_sobra = pedacos_de_fala(o.bruto, a, b, o)
        # arredonda para fora (começo para baixo, fim para cima): nunca tira áudio a mais
        qs = [(math.floor(x * FPS + 1e-6), math.ceil(y * FPS - 1e-6)) for x, y in ps]
        grupos.append((nome, qs))
        folgas.append((f_ini, f_fim, sem_sobra))
    n = len(grupos)
    dur = [sum(fb - fa for fa, fb in ps) for _, ps in grupos]

    # sobreposição entre o trecho g e o g+1: só dentro do silêncio que sobrou nas pontas
    sob = []
    for g in range(n - 1):
        livre = folgas[g][1] + folgas[g + 1][0] - 0.02
        q = int(max(0.0, min(o.sobrepor, livre)) * FPS)
        if min(dur[g], dur[g + 1]) <= 2 * q + 2:
            q = 0
        sob.append(q)

    total_p = sum(len(ps) for _, ps in grupos)
    filtros = [f"[0:v]fps={FPS},scale=1080:1920:flags=lanczos,split={total_p}"
               + "".join(f"[s{i}]" for i in range(total_p))]
    mapa, vids, auds = [], [], []
    k, inicio = 0, 0
    for g, (nome, ps) in enumerate(grupos):
        antes = sob[g - 1] if g > 0 else 0
        depois = sob[g] if g < n - 1 else 0
        tira_ini = antes if o.emenda == "j" else 0
        tira_fim = depois if o.emenda == "l" else 0
        rot, pos = [], 0
        for j, (fa, fb) in enumerate(ps):
            a, b, d = fa / FPS, fb / FPS, (fb - fa) / FPS
            filtros.append(
                f"[s{k}]trim=start_frame={fa}:end_frame={fb},setpts=PTS-STARTPTS"
                + (",hue=s=0,eq=contrast=1.18:brightness=-0.02" if nome in PB else "") + f"[pv{k}];"
                f"[0:a]atrim=start_sample={fa * SPF}:end_sample={fb * SPF},asetpts=PTS-STARTPTS"
                + (",highpass=f=450,highpass=f=450,lowpass=f=2800,lowpass=f=2800,volume=2.2" if nome in PB else "") + ",afade=t=in:d=0.01,"
                f"afade=t=out:st={d - 0.01}:d=0.01[pa{k}]")
            rot.append(f"[pv{k}][pa{k}]")
            mapa.append({"pb": nome in PB, "trecho": nome if len(ps) == 1 else f"{nome}.{j + 1}",
                         "bruto_ini": round(a, 4), "bruto_fim": round(b, 4),
                         "ed_ini": round((inicio + pos) / FPS / v, 4),
                         "ed_fim": round((inicio + pos + fb - fa) / FPS / v, 4),
                         "imagem_ini": round((inicio + tira_ini) / FPS / v, 4)})
            pos += fb - fa
            k += 1
        filtros.append("".join(rot) + f"concat=n={len(ps)}:v=1:a=1[gv{g}][ga{g}]")
        filtros.append(f"[gv{g}]trim=start_frame={tira_ini}:end_frame={dur[g] - tira_fim},"
                       f"setpts=PTS-STARTPTS[v{g}]")
        filtros.append(f"[ga{g}]adelay={round(inicio / FPS * 1000)}:all=1[a{g}]")
        vids.append(f"[v{g}]")
        auds.append(f"[a{g}]")
        inicio += dur[g] - depois
    filtros.append("".join(vids) + f"concat=n={n}:v=1:a=0[vc]")
    filtros.append("".join(auds) + f"amix=inputs={n}:normalize=0:duration=longest[ac]")
    if abs(v - 1) > 1e-6:
        filtros.append(f"[vc]setpts=PTS/{v},fps={FPS}[v];[ac]atempo={v}[a]")
    else:
        filtros.append("[vc]null[v];[ac]anull[a]")

    cmd = ["ffmpeg", "-v", "error", "-y", "-i", o.bruto, "-filter_complex", ";".join(filtros),
           "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "15",
           "-g", "30", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k",
           "-movflags", "+faststart", o.saida]
    subprocess.run(cmd, check=True)
    json.dump(mapa, open(o.saida.rsplit(".", 1)[0] + "_mapa.json", "w", encoding="utf-8"),
              indent=1, ensure_ascii=False)

    print("EMENDAS ENTRE TRECHOS (confira cada uma):")
    t = 0
    for g in range(n - 1):
        t += dur[g] - sob[g]
        aviso = ""
        if folgas[g][2] or folgas[g][1] < 0.03:
            aviso += ("  ATENÇÃO: o trecho acaba antes de o som da última palavra morrer;"
                      " marque o fim mais tarde no trechos.json")
        if folgas[g + 1][0] < 0.02:
            aviso += "  ATENÇÃO: o trecho seguinte começa sem silêncio antes da primeira palavra"
        print(f"  {grupos[g][0]} -> {grupos[g + 1][0]} em {t / FPS / v:6.2f}s | silêncio depois do fim do som "
              f"{folgas[g][1]:.2f}s | antes da próxima {folgas[g + 1][0]:.2f}s | "
              f"áudio sobreposto {sob[g] / FPS:.2f}s{aviso}")
    # mapa no formato do motor (dados/corte.json) e conferencia de quadros
    import os
    proj = os.path.dirname(os.path.dirname(os.path.abspath(o.saida))); dados = os.path.join(proj, "dados"); os.makedirs(dados, exist_ok=True)
    json.dump({"mapa": [{"fonte": [x["bruto_ini"], x["bruto_fim"]], "saida": [x["ed_ini"], x["ed_fim"]], "pb": x["pb"], "trecho": x["trecho"]} for x in mapa],
               "fps": FPS, "dur": inicio / FPS / v}, open(os.path.join(dados, "corte.json"), "w"), indent=0)
    nf = int(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", o.saida], capture_output=True, text=True).stdout.split()[0].strip(","))
    print(f"quadros: {nf} (esperado {inicio})", "OK" if nf == inicio or v != 1 else "<< DIFERENTE: nao siga antes de resolver")
    pedido_q = sum(round(b * FPS) - round(a * FPS) for _, a, b in pedidos)
    print(f"trechos={n} pedacos={total_p} tirado={(pedido_q - inicio) / FPS:.2f}s emenda={o.emenda} "
          f"duracao_final={inicio / FPS / v:.2f}s velocidade={v}")


if __name__ == "__main__":
    main()
