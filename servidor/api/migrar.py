"""Aplica no banco os arquivos de migracoes/ que ainda não rodaram.

Uso:  python migrar.py
Cada arquivo roda uma vez só, em ordem de nome, dentro de uma transação
(se der erro, nada daquele arquivo fica pela metade).
"""
import os
import sys
from pathlib import Path

import psycopg

PASTA = Path(__file__).resolve().parent / "migracoes"


def main():
    destino = os.environ.get("STUDYFLOW_BANCO", "dbname=studyflow")
    with psycopg.connect(destino) as c:
        c.execute(
            "CREATE TABLE IF NOT EXISTS migracoes_aplicadas ("
            " arquivo text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())"
        )
        c.commit()
        feitas = {r[0] for r in c.execute("SELECT arquivo FROM migracoes_aplicadas")}
        novas = [a for a in sorted(PASTA.glob("*.sql")) if a.name not in feitas]
        if not novas:
            print("Banco em dia (nenhuma migração nova).")
            return
        for arq in novas:
            with c.transaction():
                c.execute(arq.read_text(encoding="utf-8"))
                c.execute("INSERT INTO migracoes_aplicadas (arquivo) VALUES (%s)", (arq.name,))
            print("Aplicada:", arq.name)


if __name__ == "__main__":
    try:
        main()
    except psycopg.Error as e:
        print("ERRO na migração:", e, file=sys.stderr)
        sys.exit(1)
