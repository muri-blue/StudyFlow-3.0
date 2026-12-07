"""Turmas, ranking, painel da rede e eventos da turma.

Quem vê o quê (conferido aqui, não no navegador):
  - aluno: o ranking da PRÓPRIA turma (só "Maria S.", os 10 primeiros e ele) e os eventos dela;
  - professor: os alunos, o ranking e os eventos das turmas DELE; só cancela os eventos que criou;
  - secretaria: só números por escola e turma, sem nomes de alunos.

Os números vêm do que o navegador do aluno gravou (tabela dados_aluno). Um aluno
que saiba mexer no navegador pode inflar os próprios pontos; por isso há um teto
em cada número, e o ranking não deve valer nota.
"""
import re
import secrets
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from flask import g, jsonify, request

import banco

# Mesmos valores de js/rede.js (PONTOS)
PONTOS = {"sessoesFoco": 10, "diasConcluidos": 15, "metas": 5, "conquistas": 20, "diasSeguidos": 5}
TETO = {"pomodoros": 5000, "diasConcluidos": 2000, "metas": 2000, "conquistas": 100, "diasSeguidos": 366, "perguntas": 20000}
TIPOS = ("prova", "trabalho", "tarefa")
MAX_EVENTOS = 100  # eventos futuros por turma
BRASIL = timezone(timedelta(hours=-3))
try:
    BRASIL = ZoneInfo("America/Sao_Paulo")
except Exception:  # Windows sem a lista de fusos (só nos testes)
    pass

_SQL_ALUNOS = """
    SELECT u.id, u.nome, u.turma_id, u.ultimo_acesso,
           e.valor AS est,
           p.valor -> 'ranking' AS ranking,
           CASE WHEN jsonb_typeof(q.valor) = 'object'
                THEN (SELECT count(*) FROM jsonb_object_keys(q.valor)) ELSE 0 END AS conquistas,
           jsonb_array_length(jsonb_path_query_array(l.valor, '$[*].dias[*].topicos[*].feito')) AS topicos,
           jsonb_array_length(jsonb_path_query_array(l.valor, '$[*].dias[*].topicos[*].feito ? (@ == true)')) AS feitos
      FROM usuarios u
      LEFT JOIN dados_aluno e ON e.usuario_id = u.id AND e.chave = 'estatisticas'
      LEFT JOIN dados_aluno p ON p.usuario_id = u.id AND p.chave = 'perfil' AND jsonb_typeof(p.valor) = 'object'
      LEFT JOIN dados_aluno q ON q.usuario_id = u.id AND q.chave = 'conquistas'
      LEFT JOIN dados_aluno l ON l.usuario_id = u.id AND l.chave = 'planos'
     WHERE u.ativo AND NOT u.demo AND 'aluno' = ANY(u.acessos) AND u.turma_id IS NOT NULL
"""


def _numero(est, campo):
    v = est.get(campo)
    if isinstance(v, bool) or not isinstance(v, (int, float)) or v != v:
        return 0
    return int(max(0, min(v, TETO[campo])))


def _aluno(r):
    est = r["est"] if isinstance(r["est"], dict) else {}
    a = {
        "id": r["id"],
        "nome": r["nome"],
        "turma": r["turma_id"],
        "ultimoAcesso": int(r["ultimo_acesso"].timestamp() * 1000) if r["ultimo_acesso"] else None,
        "sessoesFoco": _numero(est, "pomodoros"),
        "diasConcluidos": _numero(est, "diasConcluidos"),
        "metas": _numero(est, "metas"),
        "diasSeguidos": _numero(est, "diasSeguidos"),
        "perguntas": _numero(est, "perguntas"),
        "conquistas": min(r["conquistas"], TETO["conquistas"]),
        # None = ainda não tem nenhum plano
        "progressoPlanos": round(100 * r["feitos"] / r["topicos"]) if r["topicos"] else None,
        "fora": r["ranking"] is False,
    }
    a["pontos"] = sum(a[k] * v for k, v in PONTOS.items())
    return a


def _alunos(c, turma=None):
    if turma is None:
        return [_aluno(r) for r in c.execute(_SQL_ALUNOS)]
    return [_aluno(r) for r in c.execute(_SQL_ALUNOS + " AND u.turma_id = %s ORDER BY u.nome", (turma,))]


def _ensina(turma):
    return "professor" in g.usuario["acessos"] and turma in g.usuario["turmas"]


def _estuda(turma):
    return "aluno" in g.usuario["acessos"] and g.usuario["turma_id"] == turma


def _negado():
    return jsonify(ok=False, erro="Esta turma não é sua."), 403


def _hoje():
    return datetime.now(BRASIL).date()


# ---------------- Turmas e ranking ----------------

def turmas():
    """Turmas da conta: a do aluno e/ou as do professor."""
    ids = set(g.usuario["turmas"]) if "professor" in g.usuario["acessos"] else set()
    if "aluno" in g.usuario["acessos"] and g.usuario["turma_id"]:
        ids.add(g.usuario["turma_id"])
    with banco.conexao() as c:
        linhas = c.execute(
            "SELECT t.id, t.nome, t.serie, e.nome AS escola FROM turmas t JOIN escolas e ON e.id = t.escola_id"
            " WHERE t.id = ANY(%s) ORDER BY e.nome, t.serie, t.nome",
            (list(ids),),
        ).fetchall()
    return jsonify(ok=True, turmas=linhas)


def alunos(turma):
    if not _ensina(turma):
        return _negado()
    with banco.conexao() as c:
        lista = _alunos(c, turma)
    campos = ("nome", "ultimoAcesso", "sessoesFoco", "progressoPlanos", "perguntas")
    return jsonify(ok=True, alunos=[{k: a[k] for k in campos} for a in lista])


def ranking(turma):
    if not (_ensina(turma) or _estuda(turma)):
        return _negado()
    with banco.conexao() as c:
        t = c.execute(
            "SELECT t.id, t.nome, e.nome AS escola FROM turmas t JOIN escolas e ON e.id = t.escola_id WHERE t.id = %s",
            (turma,),
        ).fetchone()
        todos = _alunos(c, turma)
    eu = next((a for a in todos if a["id"] == g.usuario["id"]), None)
    dentro = sorted(
        (a for a in todos if a["ultimoAcesso"] is not None and not a["fora"]), key=lambda a: (-a["pontos"], a["nome"])
    )
    minha = next((i for i, a in enumerate(dentro, 1) if eu and a["id"] == eu["id"]), 0)
    lista = []
    for i, a in enumerate(dentro, 1):
        # Só os 10 primeiros, o próprio aluno e quem está logo acima dele
        if i > 10 and i not in (minha, minha - 1):
            continue
        partes = a["nome"].split()
        nome = partes[0] + (f" {partes[-1][0]}." if len(partes) > 1 else "")
        lista.append({"posicao": i, "nome": nome, "pontos": a["pontos"], "voce": i == minha})
    voce = {"foraDoRanking": eu["fora"], "pontos": eu["pontos"]} if eu else None
    return jsonify(ok=True, turma=t, lista=lista, voce=voce)


# ---------------- Painel da rede (Secretaria) ----------------

def _resumo(lista):
    n = len(lista)
    limite = (datetime.now(timezone.utc).timestamp() - 7 * 86400) * 1000
    ativos = sum(1 for a in lista if a["ultimoAcesso"] is not None and a["ultimoAcesso"] >= limite)
    foco = sum(a["sessoesFoco"] for a in lista)
    prog = [a["progressoPlanos"] for a in lista if a["progressoPlanos"] is not None]
    return {
        "alunos": n,
        "ativos": ativos,
        "ativosPct": round(100 * ativos / n) if n else 0,
        "nuncaEntraram": sum(1 for a in lista if a["ultimoAcesso"] is None),
        "sessoesFoco": foco,
        "focoPorAluno": round(foco / n, 1) if n else 0,
        "progressoMedio": round(sum(prog) / len(prog)) if prog else None,
        "perguntas": sum(a["perguntas"] for a in lista),
    }


def rede():
    with banco.conexao() as c:
        escolas = c.execute("SELECT id, nome FROM escolas ORDER BY nome").fetchall()
        linhas = c.execute(
            """SELECT t.id, t.nome, t.escola_id,
                      coalesce((SELECT string_agg(u.nome, ', ' ORDER BY u.nome) FROM professor_turmas pt
                                  JOIN usuarios u ON u.id = pt.usuario_id AND u.ativo AND NOT u.demo
                                 WHERE pt.turma_id = t.id), 'Sem professor') AS professor
                 FROM turmas t ORDER BY t.serie, t.nome"""
        ).fetchall()
        todos = _alunos(c)
    por_turma = {}
    for a in todos:
        por_turma.setdefault(a["turma"], []).append(a)
    saida = []
    for e in escolas:
        ts = [t for t in linhas if t["escola_id"] == e["id"]]
        saida.append({
            "id": e["id"], "nome": e["nome"],
            **_resumo([a for t in ts for a in por_turma.get(t["id"], [])]),
            "turmas": [
                {"id": t["id"], "nome": t["nome"], "professor": t["professor"], **_resumo(por_turma.get(t["id"], []))}
                for t in ts
            ],
        })
    return jsonify(ok=True, rede=_resumo(todos), escolas=saida, totalTurmas=len(linhas))


# ---------------- Eventos da turma ----------------

def _evento(r):
    return {
        "id": r["id"], "turmaId": r["turma_id"], "titulo": r["titulo"], "data": r["data"].isoformat(), "hora": r["hora"],
        "materia": r["materia"], "tipo": r["tipo"], "prioridade": r["prioridade"], "professor": r["professor_nome"],
    }


def eventos_do_aluno(u, c):
    """Eventos da turma do aluno (de 60 dias atrás em diante). Vão junto em /api/eu e /api/dados."""
    if "aluno" not in u["acessos"] or not u["turma_id"]:
        return []
    return [
        _evento(r)
        for r in c.execute(
            "SELECT * FROM eventos_turma WHERE turma_id = %s AND data >= %s ORDER BY data, hora, id LIMIT 300",
            (u["turma_id"], _hoje() - timedelta(days=60)),
        )
    ]


def eventos(turma):
    if not _ensina(turma):
        return _negado()
    with banco.conexao() as c:
        linhas = c.execute(
            "SELECT * FROM eventos_turma WHERE turma_id = %s AND data >= %s ORDER BY data, hora, id",
            (turma, _hoje()),
        ).fetchall()
    return jsonify(ok=True, eventos=[{**_evento(r), "meu": r["professor_id"] == g.usuario["id"]} for r in linhas])


def criar_evento(turma):
    if not _ensina(turma):
        return _negado()
    corpo = request.get_json(silent=True)
    corpo = corpo if isinstance(corpo, dict) else {}

    def texto(campo, maximo):
        v = corpo.get(campo)
        v = v.replace("\x00", "").encode("utf-8", "replace").decode("utf-8") if isinstance(v, str) else ""
        return " ".join(v.split())[:maximo]

    titulo, hora, tipo = texto("titulo", 80), texto("hora", 5), texto("tipo", 20)
    try:
        dia = date.fromisoformat(texto("data", 10))
    except ValueError:
        dia = None
    if not titulo:
        return jsonify(ok=False, erro="Dê um título ao evento."), 400
    if dia is None or not _hoje() <= dia <= _hoje() + timedelta(days=366):
        return jsonify(ok=False, erro="Escolha uma data de hoje até daqui a um ano."), 400
    if hora and not re.fullmatch(r"([01][0-9]|2[0-3]):[0-5][0-9]", hora):
        return jsonify(ok=False, erro="Horário inválido."), 400
    if tipo not in TIPOS:
        return jsonify(ok=False, erro="Tipo de evento inválido."), 400
    with banco.conexao() as c:
        n = c.execute(
            "SELECT count(*) AS n FROM eventos_turma WHERE turma_id = %s AND data >= %s", (turma, _hoje())
        ).fetchone()["n"]
        if n >= MAX_EVENTOS:
            return jsonify(ok=False, erro="Esta turma já tem eventos demais. Cancele algum antes."), 400
        r = c.execute(
            "INSERT INTO eventos_turma (id, turma_id, professor_id, professor_nome, titulo, data, hora, materia, tipo, prioridade)"
            " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING *",
            ("t" + secrets.token_hex(8), turma, g.usuario["id"], g.usuario["nome"], titulo, dia, hora,
             texto("materia", 40), tipo, "alta" if tipo == "prova" else "media"),
        ).fetchone()
    return jsonify(ok=True, evento=_evento(r))


def remover_evento(turma, evento):
    if not _ensina(turma):
        return _negado()
    with banco.conexao() as c:
        r = c.execute(
            "DELETE FROM eventos_turma WHERE id = %s AND turma_id = %s AND professor_id = %s RETURNING id",
            (evento, turma, g.usuario["id"]),
        ).fetchone()
    if not r:
        return jsonify(ok=False, erro="Só quem criou o evento pode cancelar."), 404
    return jsonify(ok=True)
