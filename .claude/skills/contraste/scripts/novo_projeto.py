"""Cria um projeto HyperFrames a partir do modelo desta skill.

Uso:
    python novo_projeto.py <pasta_do_projeto_novo>

Copia assets/modelo (index.html, hyperframes.json, efeitos sonoros) e tenta copiar as
fontes do sistema para assets/fonts. Depois: coloque a base cortada em assets/base.mp4
e edite o index.html (textos, ilustrações, bloco CONFIGURAÇÃO e tempos das tags).
"""
import json
import os
import shutil
import sys
from pathlib import Path

FONTES = ["SF-Pro-Display-Bold.otf", "verdanab.ttf", "verdana.ttf"]


def pastas_de_fontes():
    p = []
    if os.name == "nt":
        p.append(Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts")
        la = os.environ.get("LOCALAPPDATA")
        if la:
            p.append(Path(la) / "Microsoft" / "Windows" / "Fonts")
    else:
        h = Path.home()
        p += [h / "Library" / "Fonts", Path("/Library/Fonts"), Path("/System/Library/Fonts"),
              Path("/System/Library/Fonts/Supplemental"), h / ".fonts", Path("/usr/share/fonts")]
    return [x for x in p if x.exists()]


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    destino = Path(sys.argv[1])
    modelo = Path(__file__).resolve().parent.parent / "assets" / "modelo"
    if destino.exists() and any(destino.iterdir()):
        sys.exit(f"A pasta {destino} já tem arquivos; escolha outra.")
    shutil.copytree(modelo, destino, dirs_exist_ok=True)
    (destino / "compositions").mkdir(exist_ok=True)
    nome = destino.name.lower().replace(" ", "-").replace("_", "-")
    (destino / "meta.json").write_text(json.dumps({"id": nome, "name": nome}, indent=2), encoding="utf-8")
    fontes = destino / "assets" / "fonts"
    fontes.mkdir(parents=True, exist_ok=True)
    faltam = []
    for f in FONTES:
        achou = None
        for p in pastas_de_fontes():
            for c in p.rglob("*"):
                if c.name.lower() == f.lower():
                    achou = c
                    break
            if achou:
                break
        if achou:
            shutil.copy(achou, fontes / f)
        else:
            faltam.append(f)
    print(f"Projeto criado em {destino}")
    if faltam:
        print("Fontes NÃO encontradas (veja references/identidade.md para a troca): " + ", ".join(faltam))


if __name__ == "__main__":
    main()
