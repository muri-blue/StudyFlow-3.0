"""Conexão com o PostgreSQL.

O endereço do banco vem da variável de ambiente STUDYFLOW_BANCO:
  - na VPS:        "dbname=studyflow"  (entra pelo socket local, sem senha)
  - no computador: ver dev.py (usa o banco de TESTE pelo túnel SSH)
"""
import os

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

_pool = None


def pool():
    global _pool
    if _pool is None:
        _pool = ConnectionPool(
            os.environ.get("STUDYFLOW_BANCO", "dbname=studyflow"),
            min_size=1,
            max_size=int(os.environ.get("STUDYFLOW_CONEXOES", "8")),
            kwargs={"row_factory": dict_row, "application_name": "studyflow-api"},
            open=True,
        )
    return _pool


def conexao():
    """Uso: with conexao() as c: c.execute(...).  Confirma no fim; desfaz se der erro."""
    return pool().connection()
