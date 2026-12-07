"""Contas de professores e da Secretaria (só quem tem o acesso "secretaria").

  GET    /api/equipe                    → escolas, turmas, pessoas e podeSecretaria
  POST   /api/equipe                    ← { tipo, matricula, nome, turmas: [ids] } → { senha, ... }
  PUT    /api/equipe/<matricula>        ← { nome, turmas: [ids] }
  POST   /api/equipe/<matricula>/senha  → { senha }  senha inicial nova
  POST   /api/equipe/<matricula>/ativo  ← { ativo }  desativar tira a pessoa na hora
  DELETE /api/equipe/<matricula>        exclui a conta (só o admin)

Quem cuida de quem:
  - Secretaria: contas de professor;
  - admin (conta com os três acessos): também as contas da Secretaria.
Contas de admin não são criadas nem alteradas por aqui, e ninguém mexe na própria.
"""
import re

from flask import g, jsonify, request

import banco
import cadastro
import sessao

PAPEIS = {"professor": "Professor(a)", "secretaria": "Secretaria de Educação"}
TURMA = re.compile(r"([a-z0-9]{1,30})-([1-9])([a-z])")
MAX_TURMAS = 60


def _tipos():
    """Tipos de conta que quem está logado pode cuidar."""
    return ["professor", "secretaria"] if sessao.eh_admin(g.usuario) else ["professor"]


# Conta de UM acesso só (o admin tem três), dos tipos permitidos, que não seja a própria
_FILTRO = "cardinality(u.acessos) = 1 AND u.acessos <@ %(tipos)s::text[] AND NOT u.demo AND u.id <> %(eu)s"


def _params(matricula=None):
    return {"tipos": _tipos(), "eu": g.usuario["id"], "m": sessao.normalizar(matricula)}


def _achar(c, matricula):
    return c.execute(
        f"SELECT u.id, u.acessos[1] AS tipo FROM usuarios u WHERE lower(u.matricula) = %(m)s AND {_FILTRO} FOR UPDATE",
        _params(matricula),
    ).fetchone()


def _nao_achou():
    return jsonify(ok=False, erro="Conta não encontrada."), 404


def _corpo():
    corpo = request.get_json(silent=True)
    return corpo if isinstance(corpo, dict) else {}


def _turmas(lista, c):
    """Confere os ids das turmas. Devolve [(id, escola, série, nome)] ou None se algum for inválido."""
    if not isinstance(lista, list) or len(lista) > MAX_TURMAS:
        return None
    escolas = {r["id"] for r in c.execute("SELECT id FROM escolas")}
    saida = {}
    for t in lista:
        m = TURMA.fullmatch(t) if isinstance(t, str) else None
        if not m or m[1] not in escolas:
            return None
        saida[t] = (t, m[1], int(m[2]), f"{m[2]}º ano {m[3].upper()}")
    return list(saida.values())


def _ligar(c, uid, turmas):
    """Troca as turmas do professor (cria as que ainda não existem)."""
    c.execute("DELETE FROM professor_turmas WHERE usuario_id = %s", (uid,))
    for tid, escola, serie, nome in turmas:
        c.execute(
            "INSERT INTO turmas (id, escola_id, serie, nome) VALUES (%s, %s, %s, %s) ON CONFLICT (id) DO NOTHING",
            (tid, escola, serie, nome),
        )
        c.execute("INSERT INTO professor_turmas (usuario_id, turma_id) VALUES (%s, %s)", (uid, tid))
    das = {t[1] for t in turmas}
    c.execute("UPDATE usuarios SET escola_id = %s WHERE id = %s", (das.pop() if len(das) == 1 else None, uid))


def listar():
    with banco.conexao() as c:
        escolas = c.execute("SELECT id, nome FROM escolas ORDER BY nome").fetchall()
        turmas = c.execute('SELECT id, escola_id AS "escolaId", nome, serie FROM turmas ORDER BY escola_id, serie, nome').fetchall()
        pessoas = c.execute(
            f"""SELECT u.matricula, u.nome, u.acessos[1] AS tipo,
                       ARRAY(SELECT turma_id FROM professor_turmas pt WHERE pt.usuario_id = u.id ORDER BY turma_id) AS turmas,
                       CASE WHEN NOT u.ativo THEN 'desativada'
                            WHEN u.ultimo_acesso IS NULL THEN 'nunca'
                            WHEN u.trocar_senha THEN 'provisoria' ELSE 'ok' END AS situacao
                  FROM usuarios u WHERE {_FILTRO} ORDER BY u.nome, u.id""",
            _params(),
        ).fetchall()
    return jsonify(ok=True, escolas=escolas, turmas=turmas, pessoas=pessoas, podeSecretaria="secretaria" in _tipos(), podeExcluir=sessao.eh_admin(g.usuario))


def criar_pessoa():
    d = _corpo()
    tipo, matricula, nome = d.get("tipo"), d.get("matricula"), cadastro.limpar_nome(d.get("nome"))
    if not isinstance(tipo, str) or tipo not in PAPEIS:
        return jsonify(ok=False, erro="Escolha o tipo de conta."), 400
    if tipo not in _tipos():
        return jsonify(ok=False, erro="Só o admin cria contas da Secretaria."), 403
    if not nome:
        return jsonify(ok=False, erro="Confira o nome (use só letras)."), 400
    if not isinstance(matricula, str) or not cadastro.MATRICULA.fullmatch(matricula):
        return jsonify(ok=False, erro="Matrícula inválida (de 3 a 20 letras e números)."), 400
    senha = cadastro.gerar_senha()
    h = sessao.gerar_hash(senha)
    with banco.conexao() as c:
        turmas = _turmas(d.get("turmas"), c) if tipo == "professor" else []
        if turmas is None:
            return jsonify(ok=False, erro="Turma inválida."), 400
        r = c.execute(
            "INSERT INTO usuarios (matricula, nome, papel, acessos, senha_hash, trocar_senha, criado_por)"
            " VALUES (%s, %s, %s, %s, %s, true, %s) ON CONFLICT ((lower(matricula))) DO NOTHING RETURNING id",
            (matricula, nome, PAPEIS[tipo], [tipo], h, g.usuario["id"]),
        ).fetchone()
        if not r:
            return jsonify(ok=False, erro="Já existe uma conta com esta matrícula."), 409
        _ligar(c, r["id"], turmas)
    return jsonify(ok=True, matricula=matricula, nome=nome, tipo=tipo, senha=senha)


def alterar(matricula):
    d = _corpo()
    nome = cadastro.limpar_nome(d.get("nome"))
    if not nome:
        return jsonify(ok=False, erro="Confira o nome (use só letras)."), 400
    with banco.conexao() as c:
        p = _achar(c, matricula)
        if not p:
            return _nao_achou()
        if p["tipo"] == "professor":
            turmas = _turmas(d.get("turmas"), c)
            if turmas is None:
                return jsonify(ok=False, erro="Turma inválida."), 400
            _ligar(c, p["id"], turmas)
        c.execute("UPDATE usuarios SET nome = %s WHERE id = %s", (nome, p["id"]))
    return jsonify(ok=True)


def nova_senha(matricula):
    senha = cadastro.gerar_senha()
    h = sessao.gerar_hash(senha)
    with banco.conexao() as c:
        p = _achar(c, matricula)
        r = p and c.execute(
            "UPDATE usuarios SET senha_hash = %s, trocar_senha = true WHERE id = %s AND ativo RETURNING matricula, nome",
            (h, p["id"]),
        ).fetchone()
        if not r:
            return _nao_achou()
        c.execute("DELETE FROM sessoes WHERE usuario_id = %s", (p["id"],))
        c.execute("DELETE FROM login_falhas WHERE lower(matricula) = %s", (sessao.normalizar(matricula),))
    return jsonify(ok=True, matricula=r["matricula"], nome=r["nome"], tipo=p["tipo"], senha=senha)


def mudar_ativo(matricula):
    ativo = _corpo().get("ativo")
    if not isinstance(ativo, bool):
        return jsonify(ok=False, erro="Pedido inválido."), 400
    with banco.conexao() as c:
        p = _achar(c, matricula)
        if not p:
            return _nao_achou()
        c.execute("UPDATE usuarios SET ativo = %s WHERE id = %s", (ativo, p["id"]))
        if not ativo:
            c.execute("DELETE FROM sessoes WHERE usuario_id = %s", (p["id"],))
    return jsonify(ok=True)


def excluir(matricula):
    if not sessao.eh_admin(g.usuario):
        return jsonify(ok=False, erro="Só o admin exclui contas."), 403
    with banco.conexao() as c:
        p = _achar(c, matricula)
        if not p:
            return _nao_achou()
        c.execute("DELETE FROM usuarios WHERE id = %s", (p["id"],))
    return jsonify(ok=True)
