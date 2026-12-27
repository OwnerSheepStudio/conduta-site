"""Prepara a build web do Conduta para o Worker conduta-game.

Uso: python jogo/preparar.py <pasta da build web>
Copia a build para jogo/dist, dividindo o que passa do limite da Cloudflare (25 MiB por
arquivo), e grava jogo/dist-meta/partes.js com a lista que o worker.js usa para remontar.
"""
import hashlib
import json
import shutil
import sys
from pathlib import Path

LIMITE = 20 * 1024 * 1024
AQUI = Path(__file__).resolve().parent


def main(origem: Path) -> None:
    if not (origem / "index.html").is_file():
        sys.exit(f"{origem} não parece uma build web (falta index.html)")
    dist, meta = AQUI / "dist", AQUI / "dist-meta"
    for pasta in (dist, meta):
        shutil.rmtree(pasta, ignore_errors=True)
        pasta.mkdir()

    grandes = {}
    for arquivo in sorted(p for p in origem.rglob("*") if p.is_file()):
        caminho = arquivo.relative_to(origem).as_posix()
        destino = dist / caminho
        destino.parent.mkdir(parents=True, exist_ok=True)
        if arquivo.stat().st_size <= LIMITE:
            shutil.copyfile(arquivo, destino)
            continue
        dados = arquivo.read_bytes()
        partes = []
        for i in range(0, len(dados), LIMITE):
            nome = f"{caminho}.parte{len(partes):02d}"
            (dist / nome).write_bytes(dados[i:i + LIMITE])
            partes.append(nome)
        grandes[caminho] = {
            "partes": partes, "bytes": len(dados),
            "hash": hashlib.sha256(dados).hexdigest()[:32],
        }
        print(f"{caminho}: {len(partes)} partes")

    (meta / "partes.js").write_text(
        "export const ARQUIVOS = " + json.dumps(grandes, indent=2, ensure_ascii=False) + ";\n",
        encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(Path(sys.argv[1]))
