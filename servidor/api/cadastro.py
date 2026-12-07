"""Cadastro de alunos (só contas com o acesso "secretaria").

  GET    /api/cadastro                    → escolas, turmas e alunos cadastrados
  POST   /api/cadastro                    ← { alunos: [{ matricula, nome, escolaId, serie, letra }] } (até 25 por vez)
                                          → { criados: [{ matricula, nome, turmaId, senha }], recusados: [{ matricula, erro }] }
  POST   /api/cadastro/<matricula>/senha  → { senha }  senha inicial nova (encerra as sessões do aluno)
  PUT    /api/cadastro/<matricula>        ← { nome, escolaId, serie, letra }  corrige o nome ou troca de turma
  POST   /api/cadastro/<matricula>/ativo  ← { ativo }  desativar tira o aluno na hora, sem apagar os estudos
  DELETE /api/cadastro/<matricula>        exclui a conta e tudo o que o aluno guardou (só o admin)

A senha inicial só aparece nessas respostas: no banco fica apenas o resumo
(argon2). Quem perder a lista gera uma senha nova.
Nada aqui mexe em contas de professor, Secretaria ou demonstração.
"""
import re
import secrets
import unicodedata

from flask import g, jsonify, request

import banco
import sessao

LOTE = 25  # o resumo da senha é lento de propósito; lotes pequenos não passam do tempo do Nginx
MATRICULA = re.compile(r"[A-Za-z0-9][A-Za-z0-9.\-]{2,19}")
NOME = re.compile(r"[^\W\d_](?:[^\W\d_]|[ '’.\-])+")

# Palavras curtas, sem acento, fáceis de ler e digitar (e que não sirvam de apelido maldoso)
PALAVRAS = (
    "abelha amigo anel areia arroz aveia balde banana barco bola bolo brisa cacto cama campo caneta capivara carta casa "
    "cereja chuva cinema coelho copo coruja dado dente doce estrela farol festa figo fita flauta floresta folha fruta "
    "gaivota gato girassol golfe jardim janela lago lua mapa milho morango nuvem onda papel "
    "peixe pera pipa planta ponte porta praia rio roda sapato sino sol tatu tigre tucano uva vela vento violeta zebra"
).split()

# Contas que esta tela pode mexer
_SO_ALUNO = "u.acessos = ARRAY['aluno']::text[] AND NOT u.demo"


def gerar_senha():
    return secrets.choice(PALAVRAS) + "".join(secrets.choice("0123456789") for _ in range(4))


def listar():
    with banco.conexao() as c:
        escolas = c.execute("SELECT id, nome FROM escolas ORDER BY nome").fetchall()
        turmas = c.execute(
            'SELECT id, escola_id AS "escolaId", nome, serie FROM turmas ORDER BY escola_id, serie, nome'
        ).fetchall()
        alunos = c.execute(
            f"""SELECT u.matricula, u.nome, u.turma_id AS "turmaId",
                       CASE WHEN NOT u.ativo THEN 'desativada'
                            WHEN u.ultimo_acesso IS NULL THEN 'nunca'
                            WHEN u.trocar_senha THEN 'provisoria' ELSE 'ok' END AS situacao
                  FROM usuarios u WHERE {_SO_ALUNO} ORDER BY u.nome, u.id"""
        ).fetchall()
    return jsonify(ok=True, escolas=escolas, turmas=turmas, alunos=alunos, podeExcluir=sessao.eh_admin(g.usuario))


def limpar_nome(nome):
    """Nome com os espaços arrumados, ou "" se não servir."""
    nome = " ".join(unicodedata.normalize("NFC", nome).split()) if isinstance(nome, str) else ""
    return nome if len(nome) <= 100 and NOME.fullmatch(nome) else ""


def _conferir(a, escolas):
    """Devolve (dados limpos, erro)."""
    if not isinstance(a, dict):
        return None, "Linha inválida"
    matricula, nome = a.get("matricula"), a.get("nome")
    escola, serie, letra = a.get("escolaId"), a.get("serie"), a.get("letra")
    if not isinstance(matricula, str) or not MATRICULA.fullmatch(matricula):
        return None, "Matrícula inválida"
    nome = limpar_nome(nome)
    if not nome:
        return None, "Nome inválido (use só letras)"
    if not isinstance(escola, str) or escola not in escolas:
        return None, "Escola não encontrada na rede"
    if type(serie) is not int or not 1 <= serie <= 9 or not isinstance(letra, str) or not re.fullmatch("[A-Z]", letra):
        return None, "Turma inválida"
    return dict(matricula=matricula, nome=nome, escola=escola, serie=serie,
                turma=f"{escola}-{serie}{letra.lower()}", turma_nome=f"{serie}º ano {letra}"), None


def _garantir_turma(c, b):
    c.execute(
        "INSERT INTO turmas (id, escola_id, nome, serie) VALUES (%(turma)s, %(escola)s, %(turma_nome)s, %(serie)s)"
        " ON CONFLICT (id) DO NOTHING", b
    )


def criar():
    corpo = request.get_json(silent=True)
    lista = corpo.get("alunos") if isinstance(corpo, dict) else None
    if not isinstance(lista, list) or not 1 <= len(lista) <= LOTE:
        return jsonify(ok=False, erro="Pedido inválido."), 400

    with banco.conexao() as c:
        escolas = {r["id"] for r in c.execute("SELECT id FROM escolas")}
    bons, recusados = [], []
    for a in lista:
        bom, erro = _conferir(a, escolas)
        if erro:
            m = a.get("matricula") if isinstance(a, dict) else ""
            recusados.append({"matricula": str(m)[:60], "erro": erro})
        else:
            # O resumo é calculado antes de abrir a gravação, para não prender o banco
            bom["senha"] = gerar_senha()
            bom["hash"] = sessao.gerar_hash(bom["senha"])
            bons.append(bom)

    criados = []
    with banco.conexao() as c:
        for b in bons:
            if c.execute("SELECT 1 FROM usuarios WHERE lower(matricula) = lower(%s)", (b["matricula"],)).fetchone():
                recusados.append({"matricula": b["matricula"], "erro": "Já existe uma conta com esta matrícula"})
                continue
            _garantir_turma(c, b)
            r = c.execute(
                "INSERT INTO usuarios (matricula, nome, senha_hash, escola_id, turma_id, trocar_senha, criado_por)"
                " VALUES (%(matricula)s, %(nome)s, %(hash)s, %(escola)s, %(turma)s, true, %(por)s)"
                " ON CONFLICT ((lower(matricula))) DO NOTHING RETURNING id",
                {**b, "por": g.usuario["id"]},
            ).fetchone()
            if r:
                criados.append({"matricula": b["matricula"], "nome": b["nome"], "turmaId": b["turma"], "senha": b["senha"]})
            else:
                recusados.append({"matricula": b["matricula"], "erro": "Já existe uma conta com esta matrícula"})
    return jsonify(ok=True, criados=criados, recusados=recusados)


def nova_senha(matricula):
    senha = gerar_senha()
    h = sessao.gerar_hash(senha)
    with banco.conexao() as c:
        r = c.execute(
            f"UPDATE usuarios u SET senha_hash = %s, trocar_senha = true"
            f" WHERE lower(u.matricula) = %s AND u.ativo AND {_SO_ALUNO} RETURNING u.id, u.matricula, u.nome, u.turma_id",
            (h, sessao.normalizar(matricula)),
        ).fetchone()
        if not r:
            return jsonify(ok=False, erro="Aluno não encontrado."), 404
        c.execute("DELETE FROM sessoes WHERE usuario_id = %s", (r["id"],))
        # Quem esqueceu a senha costuma estar travado por tentativas erradas
        c.execute("DELETE FROM login_falhas WHERE lower(matricula) = %s", (sessao.normalizar(matricula),))
    return jsonify(ok=True, matricula=r["matricula"], nome=r["nome"], turmaId=r["turma_id"], senha=senha)


def alterar(matricula):
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        return jsonify(ok=False, erro="Pedido inválido."), 400
    with banco.conexao() as c:
        escolas = {r["id"] for r in c.execute("SELECT id FROM escolas")}
        b, erro = _conferir({**d, "matricula": matricula}, escolas)
        if erro:
            return jsonify(ok=False, erro=erro + "."), 400
        m = sessao.normalizar(matricula)
        u = c.execute(f"SELECT u.id FROM usuarios u WHERE lower(u.matricula) = %s AND {_SO_ALUNO} FOR UPDATE", (m,)).fetchone()
        if not u:
            return jsonify(ok=False, erro="Aluno não encontrado."), 404
        _garantir_turma(c, b)
        c.execute(
            "UPDATE usuarios SET nome = %(nome)s, escola_id = %(escola)s, turma_id = %(turma)s WHERE id = %(id)s",
            {**b, "id": u["id"]},
        )
    return jsonify(ok=True, turmaId=b["turma"])


def mudar_ativo(matricula):
    d = request.get_json(silent=True)
    ativo = d.get("ativo") if isinstance(d, dict) else None
    if not isinstance(ativo, bool):
        return jsonify(ok=False, erro="Pedido inválido."), 400
    with banco.conexao() as c:
        u = c.execute(
            f"UPDATE usuarios u SET ativo = %s WHERE lower(u.matricula) = %s AND {_SO_ALUNO} RETURNING u.id",
            (ativo, sessao.normalizar(matricula)),
        ).fetchone()
        if not u:
            return jsonify(ok=False, erro="Aluno não encontrado."), 404
        if not ativo:
            c.execute("DELETE FROM sessoes WHERE usuario_id = %s", (u["id"],))
    return jsonify(ok=True)


def excluir(matricula):
    if not sessao.eh_admin(g.usuario):
        return jsonify(ok=False, erro="Só o admin exclui contas."), 403
    with banco.conexao() as c:
        r = c.execute(
            f"DELETE FROM usuarios u WHERE lower(u.matricula) = %s AND {_SO_ALUNO} RETURNING u.id",
            (sessao.normalizar(matricula),),
        ).fetchone()
    if not r:
        return jsonify(ok=False, erro="Aluno não encontrado."), 404
    return jsonify(ok=True)
