"""Login, sessões e senhas.

Como a sessão funciona:
  - No login, o servidor cria um código aleatório e manda num cookie
    "sf_sessao" que o JavaScript do site NÃO consegue ler (HttpOnly),
    só vale para /api, só vai por https (na VPS) e nunca é enviado
    a partir de outro site (SameSite=Strict).
  - No banco fica só o resumo (sha256) do código: quem copiar o banco
    não consegue usar as sessões.
  - A sessão vence 12 horas depois do login, ou depois de 4 horas parada.
  - O cookie não tem data de validade: some quando o navegador fecha.

Senhas: argon2id (argon2-cffi). Nunca são guardadas nem registradas em log.
Trava: 5 senhas erradas na mesma matrícula em 15 minutos, ou 100 no mesmo
endereço de internet, bloqueiam novas tentativas por 15 minutos. (O limite por
endereço é alto porque a escola inteira usa a mesma internet.)

Senha inicial: a conta criada no cadastro tem trocar_senha = true. Até a pessoa
criar a própria senha (POST /api/senha), nenhuma outra rota funciona.
"""
import hashlib
import secrets
from functools import wraps

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from flask import g, jsonify, request

import banco
import painel

COOKIE = "sf_sessao"
DURACAO_MAXIMA = "12 hours"
PARADA_MAXIMA = "4 hours"
TRAVA_JANELA = "15 minutes"
TRAVA_POR_MATRICULA = 5
TRAVA_POR_IP = 100
SENHA_MINIMA = 6
_COMUNS = {
    "abcdef", "abc123", "abcd1234", "abc12345", "qwerty", "qwerty123", "asdfgh", "senha123", "senha1234", "minhasenha",
    "studyflow", "studyflow123", "idebinha", "capivara", "123mudar", "mudar123", "aluno123", "escola", "escola123",
    "santarosa", "102030", "123123", "112233", "121212", "123321", "654321", "1q2w3e", "1q2w3e4r", "admin26", "brasil", "flamengo",
}

_hasher = PasswordHasher()  # argon2id com os parâmetros recomendados
# Usado quando a matrícula não existe, para a resposta demorar o mesmo tanto
_HASH_FALSO = _hasher.hash(secrets.token_urlsafe(16))


def gerar_hash(senha):
    return _hasher.hash(senha)


def normalizar(matricula):
    return str(matricula or "").strip().lower()[:60]


def _resumo(token):
    return hashlib.sha256(token.encode("ascii")).digest()


def ip_cliente():
    # Na VPS o Waitress já troca remote_addr pelo IP real (X-Forwarded-For do Nginx)
    return request.remote_addr


_SQL_USUARIO = """
    SELECT u.id, u.matricula, u.nome, u.papel, u.acessos, u.demo, u.turma_id, u.dados_versao, u.trocar_senha,
           t.nome AS turma_nome, e.nome AS escola_nome,
           coalesce(array_agg(pt.turma_id ORDER BY pt.turma_id)
                    FILTER (WHERE pt.turma_id IS NOT NULL), '{{}}') AS turmas
      FROM usuarios u
      LEFT JOIN turmas t ON t.id = u.turma_id
      LEFT JOIN escolas e ON e.id = coalesce(u.escola_id, t.escola_id)
      LEFT JOIN professor_turmas pt ON pt.usuario_id = u.id
     WHERE {filtro}
     GROUP BY u.id, t.nome, e.nome
"""


def _para_site(r):
    """Usuário no mesmo formato que o site já usa (sessionStorage)."""
    return {
        "matricula": r["matricula"],
        "nome": r["nome"],
        "papel": r["papel"],
        "turma": r["turma_nome"],
        "escola": r["escola_nome"],
        "demo": r["demo"],
        "acessos": list(r["acessos"]),
        "turmaId": r["turma_id"],
        "turmas": list(r["turmas"]),
        "trocarSenha": r["trocar_senha"],
    }


def _travado(c, matricula, ip):
    r = c.execute(
        "SELECT"
        " (SELECT count(*) FROM login_falhas WHERE lower(matricula) = %s AND quando > now() - %s::interval) AS por_matricula,"
        " (SELECT count(*) FROM login_falhas WHERE ip = %s AND quando > now() - %s::interval) AS por_ip",
        (matricula, TRAVA_JANELA, ip, TRAVA_JANELA),
    ).fetchone()
    return r["por_matricula"] >= TRAVA_POR_MATRICULA or r["por_ip"] >= TRAVA_POR_IP


def entrar():
    dados = request.get_json(silent=True) or {}
    matricula = normalizar(dados.get("matricula"))
    senha = dados.get("senha")
    if not matricula or not isinstance(senha, str) or not senha or len(senha) > 200:
        return jsonify(ok=False, erro="Matrícula ou senha incorretas."), 401
    ip = ip_cliente()

    with banco.conexao() as c:
        # Faxina rápida: tentativas e sessões velhas
        c.execute("DELETE FROM login_falhas WHERE quando < now() - interval '1 day'")
        c.execute(
            "DELETE FROM sessoes WHERE expira_em < now() OR usada_em < now() - %s::interval",
            (PARADA_MAXIMA,),
        )
        if _travado(c, matricula, ip):
            return jsonify(ok=False, erro="Muitas tentativas erradas. Espere 15 minutos e tente de novo."), 429

        u = c.execute(
            "SELECT id, senha_hash FROM usuarios WHERE lower(matricula) = %s AND ativo",
            (matricula,),
        ).fetchone()

        certo = False
        try:
            certo = _hasher.verify((u and u["senha_hash"]) or _HASH_FALSO, senha) and bool(u and u["senha_hash"])
        except (VerifyMismatchError, VerificationError, InvalidHashError):
            certo = False

        if not certo:
            c.execute("INSERT INTO login_falhas (matricula, ip) VALUES (%s, %s)", (matricula, ip))
            return jsonify(ok=False, erro="Matrícula ou senha incorretas."), 401

        if _hasher.check_needs_rehash(u["senha_hash"]):
            c.execute("UPDATE usuarios SET senha_hash = %s WHERE id = %s", (gerar_hash(senha), u["id"]))
        c.execute("DELETE FROM login_falhas WHERE lower(matricula) = %s", (matricula,))
        # Com a senha inicial, só conta como acesso depois de criar a própria senha
        c.execute("UPDATE usuarios SET ultimo_acesso = now() WHERE id = %s AND NOT trocar_senha", (u["id"],))

        token = secrets.token_urlsafe(32)
        c.execute(
            "INSERT INTO sessoes (token_hash, usuario_id, expira_em) VALUES (%s, %s, now() + %s::interval)",
            (_resumo(token), u["id"], DURACAO_MAXIMA),
        )
        perfil = c.execute(_SQL_USUARIO.format(filtro="u.id = %s"), (u["id"],)).fetchone()

    resp = jsonify(ok=True, usuario=_para_site(perfil))
    resp.set_cookie(COOKIE, token, httponly=True, secure=request.is_secure, samesite="Strict", path="/api")
    return resp


def usuario_da_sessao():
    """Usuário logado (dict do banco) ou None. Renova o "parada desde"."""
    token = request.cookies.get(COOKIE)
    if not token or len(token) > 100:
        return None
    with banco.conexao() as c:
        s = c.execute(
            "UPDATE sessoes SET usada_em = now()"
            " WHERE token_hash = %s AND expira_em > now() AND usada_em > now() - %s::interval"
            " RETURNING usuario_id",
            (_resumo(token), PARADA_MAXIMA),
        ).fetchone()
        if not s:
            return None
        return c.execute(
            _SQL_USUARIO.format(filtro="u.id = %s AND u.ativo"), (s["usuario_id"],)
        ).fetchone()


def exige_login(acesso=None, senha_inicial=False):
    """Decorador: a rota só roda com sessão válida (e, se pedido, com aquele acesso).
    Quem ainda está com a senha inicial só passa se senha_inicial=True."""

    def decorar(f):
        @wraps(f)
        def rodar(*a, **kw):
            u = usuario_da_sessao()
            if not u:
                return jsonify(ok=False, erro="Sua sessão terminou. Entre de novo."), 401
            if u["trocar_senha"] and not senha_inicial:
                return jsonify(ok=False, erro="Crie sua senha antes de continuar."), 403
            if acesso and acesso not in u["acessos"]:
                return jsonify(ok=False, erro="Sem permissão."), 403
            g.usuario = u
            return f(*a, **kw)

        return rodar

    return decorar


def eh_admin(u):
    """Admin: a conta com os três acessos (nenhuma é criada pelo site)."""
    return {"aluno", "professor", "secretaria"} <= set(u["acessos"])


def sair():
    token = request.cookies.get(COOKIE)
    if token and len(token) <= 100:
        with banco.conexao() as c:
            c.execute("DELETE FROM sessoes WHERE token_hash = %s", (_resumo(token),))
    resp = jsonify(ok=True)
    resp.delete_cookie(COOKIE, path="/api", secure=request.is_secure, httponly=True, samesite="Strict")
    return resp


def eu():
    with banco.conexao() as c:
        eventos = painel.eventos_do_aluno(g.usuario, c)
    return jsonify(ok=True, usuario=_para_site(g.usuario), dadosVersao=g.usuario["dados_versao"], eventosTurma=eventos)


def _senha_ruim(nova, matricula):
    """Por que a senha nova não serve (ou None)."""
    if len(nova) < SENHA_MINIMA:
        return f"A senha precisa ter pelo menos {SENHA_MINIMA} caracteres."
    if len(nova) > 200:
        return "A senha é comprida demais."
    simples = nova.strip().lower()
    if simples == normalizar(matricula):
        return "A senha não pode ser igual à matrícula."
    if len(set(simples)) < 3 or simples in _COMUNS or simples in "01234567890123456789" or simples in "98765432109876543210":
        return "Essa senha é muito fácil de adivinhar. Escolha outra."
    return None


def mudar_senha():
    """POST /api/senha { atual, nova } → encerra as outras sessões da conta."""
    dados = request.get_json(silent=True)
    dados = dados if isinstance(dados, dict) else {}
    atual, nova = dados.get("atual"), dados.get("nova")
    if not isinstance(atual, str) or not isinstance(nova, str) or not atual or len(atual) > 200:
        return jsonify(ok=False, erro="Preencha a senha atual e a nova."), 400
    uid, matricula = g.usuario["id"], normalizar(g.usuario["matricula"])
    ruim = _senha_ruim(nova, matricula)
    if ruim:
        return jsonify(ok=False, erro=ruim), 400

    with banco.conexao() as c:
        if _travado(c, matricula, ip_cliente()):
            return jsonify(ok=False, erro="Muitas tentativas erradas. Espere 15 minutos e tente de novo."), 429
        h = c.execute("SELECT senha_hash FROM usuarios WHERE id = %s FOR UPDATE", (uid,)).fetchone()["senha_hash"]
        try:
            _hasher.verify(h or _HASH_FALSO, atual)
        except (VerificationError, InvalidHashError):
            c.execute("INSERT INTO login_falhas (matricula, ip) VALUES (%s, %s)", (matricula, ip_cliente()))
            return jsonify(ok=False, erro="A senha atual está errada."), 400
        if nova == atual:
            return jsonify(ok=False, erro="A senha nova precisa ser diferente da atual."), 400
        c.execute(
            "UPDATE usuarios SET senha_hash = %s, trocar_senha = false, ultimo_acesso = now() WHERE id = %s",
            (gerar_hash(nova), uid),
        )
        c.execute("DELETE FROM sessoes WHERE usuario_id = %s AND token_hash <> %s", (uid, _resumo(request.cookies[COOKIE])))
        c.execute("DELETE FROM login_falhas WHERE lower(matricula) = %s", (matricula,))
    return jsonify(ok=True, usuario=_para_site({**g.usuario, "trocar_senha": False}))
