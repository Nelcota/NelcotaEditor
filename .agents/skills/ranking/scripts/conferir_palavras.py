"""Confere se o corte comeu alguma palavra.

Uso:
    python conferir_palavras.py <antes> <depois>

<antes>  = transcrição dos trechos escolhidos antes de tirar respiros/emendar
           (ou o roteiro do que deveria ser dito).
<depois> = transcrição da base cortada.
Cada um pode ser um .txt com o texto, ou um .json com lista de palavras
([inicio, fim, "palavra"], {"word": ...}, {"text": ...} ou strings).

Mostra só as diferenças. Diferença de transcrição (ex.: "desse" virou "deles") NÃO
prova que está certo nem errado: toda diferença tem que ser ouvida no vídeo.
Palavra que some ("delete") é corte comendo fala até prova em contrário.
"""
import difflib
import json
import re
import sys


def palavras(caminho):
    bruto = open(caminho, encoding="utf-8").read()
    if caminho.lower().endswith(".json"):
        dados = json.loads(bruto)
        if isinstance(dados, dict):
            dados = dados.get("words") or dados.get("palavras") or dados.get("segments") or []
        partes = []
        for w in dados:
            if isinstance(w, str):
                partes.append(w)
            elif isinstance(w, dict):
                partes.append(str(w.get("word") or w.get("text") or w.get("palavra") or ""))
            elif isinstance(w, (list, tuple)):
                partes.append(" ".join(str(x) for x in w if isinstance(x, str)))
        bruto = " ".join(partes)
    bruto = re.sub(r"\[[0-9.:]+\]", " ", bruto)
    return re.findall(r"[0-9a-zà-ÿ]+", bruto.lower())


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    antes, depois = palavras(sys.argv[1]), palavras(sys.argv[2])
    achou = 0
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, antes, depois, autojunk=False).get_opcodes():
        if tag == "equal":
            continue
        achou += 1
        nome = {"delete": "SUMIU", "replace": "MUDOU", "insert": "APARECEU"}[tag]
        ctx = " ".join(antes[max(0, i1 - 3):i1])
        print(f"{nome}: ...{ctx} [{' '.join(antes[i1:i2])}] -> [{' '.join(depois[j1:j2])}]")
    print(f"palavras antes={len(antes)} depois={len(depois)} diferenças={achou}")
    if achou:
        print("Ouça cada diferença no vídeo antes de seguir.")


if __name__ == "__main__":
    main()
