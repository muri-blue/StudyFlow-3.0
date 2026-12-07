"""StudyFlow — API (o programa que fica entre o site e o banco).

O site nunca fala direto com o banco: pede aqui, e aqui se confere
quem está logado e o que essa conta pode ver.

Na VPS roda com o Waitress, só em 127.0.0.1:8000, e o Nginx repassa
https://gabrielcaio.tech/api/... para cá.
No computador, use dev.py (serve o site E a API em http://localhost:5500).
"""
from flask import Flask, jsonify, request

import banco
import cadastro
import dados
import equipe
import painel
import sessao

app = Flask(__name__)
app.json.ensure_ascii = False
app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024  # nenhum pedido maior que 2 MB

VERSAO = "8"


@app.before_request
def so_do_proprio_site():
    """Pedidos que mudam algo precisam do cabeçalho X-StudyFlow, que outro site
    não consegue mandar sem permissão do navegador (proteção contra CSRF,
    somada ao cookie SameSite=Strict)."""
    if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get("X-StudyFlow") != "1":
        return jsonify(ok=False, erro="Pedido recusado."), 403


app.add_url_rule("/api/entrar", "entrar", sessao.entrar, methods=["POST"])
app.add_url_rule("/api/sair", "sair", sessao.sair, methods=["POST"])
app.add_url_rule("/api/senha", "senha", sessao.exige_login(senha_inicial=True)(sessao.mudar_senha), methods=["POST"])
app.add_url_rule("/api/eu", "eu", sessao.exige_login()(sessao.eu), methods=["GET"])
app.add_url_rule("/api/dados", "dados_baixar", sessao.exige_login()(dados.baixar), methods=["GET"])
app.add_url_rule("/api/dados", "dados_gravar", sessao.exige_login()(dados.gravar), methods=["POST"])


def rota(metodo, caminho, f, acesso=None):
    app.add_url_rule(caminho, f"{f.__module__}_{f.__name__}", sessao.exige_login(acesso)(dados.mesma_conta(f)), methods=[metodo])


rota("GET", "/api/turmas", painel.turmas)
rota("GET", "/api/turmas/<turma>/alunos", painel.alunos, "professor")
rota("GET", "/api/turmas/<turma>/ranking", painel.ranking)
rota("GET", "/api/turmas/<turma>/eventos", painel.eventos, "professor")
rota("POST", "/api/turmas/<turma>/eventos", painel.criar_evento, "professor")
rota("DELETE", "/api/turmas/<turma>/eventos/<evento>", painel.remover_evento, "professor")
rota("GET", "/api/rede", painel.rede, "secretaria")
rota("GET", "/api/cadastro", cadastro.listar, "secretaria")
rota("POST", "/api/cadastro", cadastro.criar, "secretaria")
rota("POST", "/api/cadastro/<matricula>/senha", cadastro.nova_senha, "secretaria")
rota("PUT", "/api/cadastro/<matricula>", cadastro.alterar, "secretaria")
rota("POST", "/api/cadastro/<matricula>/ativo", cadastro.mudar_ativo, "secretaria")
rota("DELETE", "/api/cadastro/<matricula>", cadastro.excluir, "secretaria")
rota("GET", "/api/equipe", equipe.listar, "secretaria")
rota("POST", "/api/equipe", equipe.criar_pessoa, "secretaria")
rota("PUT", "/api/equipe/<matricula>", equipe.alterar, "secretaria")
rota("POST", "/api/equipe/<matricula>/senha", equipe.nova_senha, "secretaria")
rota("POST", "/api/equipe/<matricula>/ativo", equipe.mudar_ativo, "secretaria")
rota("DELETE", "/api/equipe/<matricula>", equipe.excluir, "secretaria")


@app.get("/api/saude")
def saude():
    """Confere se o programa e o banco estão respondendo."""
    try:
        with banco.conexao() as c:
            r = c.execute(
                "SELECT current_database() AS banco,"
                " (SELECT count(*) FROM escolas) AS escolas,"
                " (SELECT max(arquivo) FROM migracoes_aplicadas) AS migracao"
            ).fetchone()
        return jsonify(ok=True, versao=VERSAO, banco=r["banco"], escolas=r["escolas"], migracao=r["migracao"])
    except Exception:
        app.logger.exception("banco fora do ar")
        return jsonify(ok=False, erro="Banco de dados indisponível."), 503


@app.errorhandler(404)
def nao_encontrado(e):
    return jsonify(ok=False, erro="Não encontrado."), 404


@app.errorhandler(405)
def metodo_errado(e):
    return jsonify(ok=False, erro="Método não permitido."), 405


@app.errorhandler(413)
def grande_demais(e):
    return jsonify(ok=False, erro="Pedido grande demais."), 413


@app.errorhandler(500)
def erro_interno(e):
    return jsonify(ok=False, erro="Erro no servidor."), 500


@app.after_request
def sem_cache(resp):
    # Respostas da API nunca ficam guardadas no navegador nem em proxies
    if resp.mimetype == "application/json":
        resp.headers["Cache-Control"] = "no-store"
    return resp
