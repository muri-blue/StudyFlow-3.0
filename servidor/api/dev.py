"""StudyFlow — servidor de TESTES no computador (substitui o servidor.py).

Uso, na pasta servidor/api:
    .venv\\Scripts\\python dev.py                 (site + API)
    .venv\\Scripts\\python dev.py --migrar        (aplica migrações no banco de teste)
    .venv\\Scripts\\python dev.py contas listar   (ferramenta de contas no banco de teste)

Abre http://localhost:5500 com o site E a API juntos.
A API usa o banco de TESTE da VPS (studyflow_teste), nunca o banco real:
este programa abre um túnel SSH (com a chave studyflow_vps) da porta
15432 deste computador até o PostgreSQL da VPS.

A senha do banco de teste fica em servidor/api/.senha-banco-teste
(fora do site; é baixada da VPS na primeira vez).
"""
import atexit
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
SITE = (AQUI / ".." / ".." / "StudyFlow-2.0-main" / "StudyFlow-main").resolve()
CHAVE = Path.home() / ".ssh" / "studyflow_vps"
VPS = "root@189.24.34.21"
PORTA_SITE = 5500
PORTA_TUNEL = 15432
ARQ_SENHA = AQUI / ".senha-banco-teste"


def porta_aberta(porta):
    with socket.socket() as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", porta)) == 0


def ssh(*args, **kw):
    return subprocess.run(["ssh", "-i", str(CHAVE), "-o", "BatchMode=yes", *args], **kw)


def senha_teste():
    if not ARQ_SENHA.exists():
        r = ssh(VPS, "cat /etc/studyflow/senha-banco-teste", capture_output=True, text=True, timeout=30)
        if r.returncode != 0:
            sys.exit("Não consegui buscar a senha do banco de teste na VPS: " + r.stderr.strip())
        ARQ_SENHA.write_text(r.stdout.strip(), encoding="utf-8")
    return ARQ_SENHA.read_text(encoding="utf-8").strip()


def abrir_tunel():
    if porta_aberta(PORTA_TUNEL):
        return  # já tem um túnel aberto
    p = subprocess.Popen(
        ["ssh", "-i", str(CHAVE), "-o", "BatchMode=yes", "-o", "ExitOnForwardFailure=yes",
         "-o", "ServerAliveInterval=30", "-N", "-L", f"127.0.0.1:{PORTA_TUNEL}:127.0.0.1:5432", VPS]
    )
    atexit.register(p.terminate)
    for _ in range(40):
        if porta_aberta(PORTA_TUNEL):
            return
        if p.poll() is not None:
            break
        time.sleep(0.25)
    sys.exit("Não consegui abrir o túnel SSH até a VPS.")


def main():
    abrir_tunel()
    os.environ["STUDYFLOW_BANCO"] = (
        f"host=127.0.0.1 port={PORTA_TUNEL} dbname=studyflow_teste user=studyflow_teste password={senha_teste()}"
    )
    os.environ.setdefault("STUDYFLOW_MODO", "dev")

    if "--migrar" in sys.argv:
        import migrar
        migrar.main()
        return
    if len(sys.argv) > 1 and sys.argv[1] == "contas":
        # Ex.: dev.py contas demo   → ferramenta de contas no banco de TESTE
        import contas
        sys.argv = sys.argv[1:]
        contas.main()
        return

    from flask import send_from_directory
    from waitress import serve

    import dev_ia
    from app import app

    dev_ia.ligar(app)  # IA de teste: só neste computador

    @app.get("/")
    @app.get("/<path:caminho>")
    def site(caminho="index.html"):
        if caminho.startswith("api/"):
            return app.response_class('{"ok":false,"erro":"Não encontrado."}', 404, mimetype="application/json")
        resp = send_from_directory(SITE, caminho)
        resp.headers["Cache-Control"] = "no-cache"
        return resp

    print(f"StudyFlow (testes) em http://localhost:{PORTA_SITE}  — banco: studyflow_teste na VPS  (Ctrl+C para parar)")
    serve(app, host="0.0.0.0", port=PORTA_SITE, threads=8)


if __name__ == "__main__":
    main()
