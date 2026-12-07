"""Dados do aluno (calendário, planos, metas, Idebinha, conversas...).

Cada conta só lê e grava os PRÓPRIOS dados: a conta vem sempre da sessão,
nunca do que o site mandou. O site manda também a matrícula da aba no
cabeçalho X-StudyFlow-Conta; se não for a da sessão (outra pessoa entrou em
outra aba do mesmo navegador), recusa com 409, para não misturar contas.

  GET  /api/dados  → { versao, dados: { chave: valor }, eventosTurma }
  POST /api/dados  ← { mudancas: [{ chave, valor }] }  (valor null = apagar)
                   → { antes, versao, recusadas: [chaves] }
"""
import json
import re
from functools import wraps
from urllib.parse import unquote

from flask import g, jsonify, request

import banco
import painel
import sessao

CHAVE_VALIDA = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,59}")
MAX_CHAVES = 40
MAX_VALOR = 1024 * 1024       # 1 MB por chave
MAX_CONTA = 5 * 1024 * 1024   # 5 MB por conta


def mesma_conta(f):
    @wraps(f)
    def rodar(*a, **kw):
        conta = sessao.normalizar(unquote(request.headers.get("X-StudyFlow-Conta", "")))
        if conta != sessao.normalizar(g.usuario["matricula"]):
            return jsonify(ok=False, erro="Outra conta entrou neste navegador. Entre de novo."), 409
        return f(*a, **kw)

    return rodar


def _limpo(v):
    """Tira o que o PostgreSQL não aceita em jsonb (caractere nulo, emoji cortado ao meio)."""
    if isinstance(v, str):
        return v.replace("\x00", "").encode("utf-8", "replace").decode("utf-8")
    if isinstance(v, list):
        return [_limpo(x) for x in v]
    if isinstance(v, dict):
        return {_limpo(k): _limpo(x) for k, x in v.items()}
    return v


@mesma_conta
def baixar():
    uid = g.usuario["id"]
    with banco.conexao() as c:
        # A versão é lida ANTES: se alguém gravar no meio, o site só baixa de novo depois
        versao = c.execute("SELECT dados_versao FROM usuarios WHERE id = %s", (uid,)).fetchone()["dados_versao"]
        linhas = c.execute("SELECT chave, valor FROM dados_aluno WHERE usuario_id = %s", (uid,)).fetchall()
        eventos = painel.eventos_do_aluno(g.usuario, c)
    return jsonify(ok=True, versao=versao, dados={r["chave"]: r["valor"] for r in linhas}, eventosTurma=eventos)


@mesma_conta
def gravar():
    corpo = request.get_json(silent=True)
    mudancas = corpo.get("mudancas") if isinstance(corpo, dict) else None
    if not isinstance(mudancas, list) or len(mudancas) > 100:
        return jsonify(ok=False, erro="Pedido inválido."), 400

    apagar, salvar, recusadas = [], [], []
    for m in mudancas:
        chave = m.get("chave") if isinstance(m, dict) else None
        if not isinstance(chave, str) or not CHAVE_VALIDA.fullmatch(chave):
            recusadas.append(str(chave)[:60])
        elif m.get("valor") is None:
            apagar.append(chave)
        else:
            try:
                texto = json.dumps(_limpo(m["valor"]), ensure_ascii=False, allow_nan=False)
            except ValueError:
                recusadas.append(chave)
                continue
            salvar.append((chave, texto, len(texto.encode("utf-8"))))

    uid = g.usuario["id"]
    with banco.conexao() as c:
        # Também tranca a linha da conta: duas gravações da mesma conta não se cruzam
        versao = c.execute(
            "UPDATE usuarios SET dados_versao = dados_versao + 1 WHERE id = %s RETURNING dados_versao", (uid,)
        ).fetchone()["dados_versao"]
        if apagar:
            c.execute("DELETE FROM dados_aluno WHERE usuario_id = %s AND chave = ANY(%s)", (uid, apagar))
        tamanhos = {
            r["chave"]: r["tam"]
            for r in c.execute(
                "SELECT chave, octet_length(valor::text) AS tam FROM dados_aluno WHERE usuario_id = %s", (uid,)
            )
        }
        for chave, texto, tam in salvar:
            depois = {**tamanhos, chave: tam}
            if tam > MAX_VALOR or len(depois) > MAX_CHAVES or sum(depois.values()) > MAX_CONTA:
                recusadas.append(chave)
                continue
            tamanhos = depois
            c.execute(
                "INSERT INTO dados_aluno (usuario_id, chave, valor) VALUES (%s, %s, %s::jsonb)"
                " ON CONFLICT (usuario_id, chave) DO UPDATE SET valor = excluded.valor, atualizado_em = now()",
                (uid, chave, texto),
            )
    return jsonify(ok=True, antes=versao - 1, versao=versao, recusadas=recusadas)
