"""StudyFlow — ferramenta de contas (roda no terminal da VPS, não no site).

Na VPS:
    cd /opt/studyflow/api
    sudo -u studyflow /opt/studyflow/venv/bin/python contas.py listar
    sudo -u studyflow /opt/studyflow/venv/bin/python contas.py senha MATRICULA      (pede a senha nova, sem mostrar)
    sudo -u studyflow /opt/studyflow/venv/bin/python contas.py desativar MATRICULA
    sudo -u studyflow /opt/studyflow/venv/bin/python contas.py ativar MATRICULA
    sudo -u studyflow /opt/studyflow/venv/bin/python contas.py demo                 (cria/atualiza as 4 contas de teste, mesma senha)
    sudo -u studyflow /opt/studyflow/venv/bin/python contas.py demo --sem-senha     (cria as 4 sem senha; não mexe na senha de quem já tem)

A senha nunca aparece na tela nem fica no histórico: é pedida com getpass,
ou lida da variável de ambiente STUDYFLOW_SENHA (para scripts).
Trocar a senha encerra as sessões abertas daquela conta.
"""
import getpass
import os
import sys

import banco
from sessao import gerar_hash, normalizar

CONTAS_TESTE = [
    # Admin: tem a função de todas as contas (aluno, professor e gestão)
    dict(matricula="admin", nome="Admin Teste", papel="Administrador", acessos=["aluno", "professor", "secretaria"],
         escola_id=None, turma_id=None, demo=True, turmas=["pedroivo-8a", "pedroivo-8b"]),
    dict(matricula="aluno", nome="Aluno Teste", papel="Aluno(a)", acessos=["aluno"],
         escola_id="pedroivo", turma_id="pedroivo-8a", demo=False, turmas=[]),
    dict(matricula="professor", nome="Professora Teste", papel="Professor(a)", acessos=["professor"],
         escola_id="pedroivo", turma_id=None, demo=False, turmas=["pedroivo-8a", "pedroivo-8b"]),
    # Gestão: fica com a Secretaria Municipal de Educação
    dict(matricula="gestao", nome="Secretaria Teste", papel="Secretaria de Educação", acessos=["secretaria"],
         escola_id=None, turma_id=None, demo=False, turmas=[]),
]


def pedir_senha():
    s = os.environ.get("STUDYFLOW_SENHA")
    if s is None:
        s = getpass.getpass("Senha nova: ")
        if getpass.getpass("Repita a senha: ") != s:
            sys.exit("As senhas não conferem.")
    if len(s) < 6:
        sys.exit("A senha precisa ter pelo menos 6 caracteres.")
    return s


def listar():
    with banco.conexao() as c:
        for r in c.execute(
            "SELECT matricula, nome, papel, array_to_string(acessos, ',') AS acessos, ativo,"
            " senha_hash IS NOT NULL AS tem_senha, to_char(ultimo_acesso, 'DD/MM/YYYY HH24:MI') AS ultimo"
            " FROM usuarios ORDER BY matricula"
        ):
            print(f"{r['matricula']:<14} {r['nome']:<22} {r['acessos']:<26} "
                  f"{'ativa' if r['ativo'] else 'DESATIVADA':<10} {'com senha' if r['tem_senha'] else 'SEM SENHA':<10} {r['ultimo'] or '-'}")


def trocar_senha(matricula):
    m = normalizar(matricula)
    h = gerar_hash(pedir_senha())
    with banco.conexao() as c:
        r = c.execute("UPDATE usuarios SET senha_hash = %s, trocar_senha = false WHERE lower(matricula) = %s RETURNING id", (h, m)).fetchone()
        if not r:
            sys.exit(f"Matrícula {m} não encontrada.")
        c.execute("DELETE FROM sessoes WHERE usuario_id = %s", (r["id"],))
    print(f"Senha de {m} trocada (sessões abertas encerradas).")


def mudar_ativo(matricula, ativo):
    m = normalizar(matricula)
    with banco.conexao() as c:
        r = c.execute("UPDATE usuarios SET ativo = %s WHERE lower(matricula) = %s RETURNING id", (ativo, m)).fetchone()
        if not r:
            sys.exit(f"Matrícula {m} não encontrada.")
        if not ativo:
            c.execute("DELETE FROM sessoes WHERE usuario_id = %s", (r["id"],))
    print(f"Conta {m} {'ativada' if ativo else 'desativada'}.")


def demo(sem_senha=False):
    # sem_senha: cria as contas sem nenhuma senha (ninguém entra) — depois
    # o dono define a de cada uma com "contas.py senha MATRICULA".
    # Só no banco de teste: no real, as contas são criadas pelo site.
    with banco.conexao() as c:
        if c.execute("SELECT current_database() AS b").fetchone()["b"] != "studyflow_teste":
            sys.exit("As contas de teste só podem ser criadas no banco de teste.")
    h = None if sem_senha else gerar_hash(pedir_senha())
    with banco.conexao() as c:
        for conta in CONTAS_TESTE:
            r = c.execute(
                """INSERT INTO usuarios (matricula, senha_hash, nome, papel, acessos, escola_id, turma_id, demo)
                   VALUES (%(matricula)s, %(h)s, %(nome)s, %(papel)s, %(acessos)s, %(escola_id)s, %(turma_id)s, %(demo)s)
                   ON CONFLICT ((lower(matricula))) DO UPDATE SET
                       senha_hash = coalesce(EXCLUDED.senha_hash, usuarios.senha_hash),
                       trocar_senha = usuarios.trocar_senha AND EXCLUDED.senha_hash IS NULL,
                       nome = EXCLUDED.nome, papel = EXCLUDED.papel,
                       acessos = EXCLUDED.acessos, escola_id = EXCLUDED.escola_id,
                       turma_id = EXCLUDED.turma_id, demo = EXCLUDED.demo, ativo = true
                   RETURNING id""",
                dict(conta, h=h),
            ).fetchone()
            c.execute("DELETE FROM professor_turmas WHERE usuario_id = %s", (r["id"],))
            c.execute("DELETE FROM sessoes WHERE usuario_id = %s", (r["id"],))
            for t in conta["turmas"]:
                c.execute("INSERT INTO professor_turmas (usuario_id, turma_id) VALUES (%s, %s)", (r["id"], t))
    print("Contas de teste prontas:", ", ".join(c["matricula"] for c in CONTAS_TESTE))


def main():
    a = sys.argv[1:]
    if a == ["listar"]:
        listar()
    elif len(a) == 2 and a[0] == "senha":
        trocar_senha(a[1])
    elif len(a) == 2 and a[0] in ("ativar", "desativar"):
        mudar_ativo(a[1], a[0] == "ativar")
    elif a == ["demo"]:
        demo()
    elif a == ["demo", "--sem-senha"]:
        demo(sem_senha=True)
    else:
        print(__doc__)
        sys.exit(1)


if __name__ == "__main__":
    main()
