# Monta backups/studyflow-backup-DATA.zip (codigo + banco completo) para guardar no GitHub PRIVADO
import subprocess, sys, zipfile, re, datetime
from pathlib import Path
R = Path(r"C:\Users\robot\Downloads\StudyFlow-2.0-main")
cmd = "cd /tmp && sudo -u postgres pg_dump --no-owner --no-privileges studyflow"
r = subprocess.run(["ssh", "-i", str(Path.home() / ".ssh/studyflow_vps"), "-o", "BatchMode=yes", "root@189.24.34.21", cmd], capture_output=True)
assert r.returncode == 0, r.stderr
out, col, cont, contas = [], None, {}, []
tab = None
for l in r.stdout.decode("utf-8").split("\n"):
    m = re.match(r"COPY public\.(\w+) \((.*)\) FROM stdin;", l)
    if m:
        tab, cols = m[1], m[2].split(", "); cont[tab] = 0
        out.append(l); continue
    if tab:
        if l == "\\.": tab = None
        else:
            cont[tab] += 1
            if tab == "usuarios":
                v = l.split("\t")
                contas.append((v[cols.index("demo")], v[cols.index("papel")]))
    out.append(l)
sql = "\n".join(out)
assert "$argon2" in sql and "PostgreSQL database dump complete" in sql
d = datetime.date.today().isoformat()
pasta = R / "backups"; pasta.mkdir(exist_ok=True)
z = pasta / f"studyflow-backup-{d}.zip"
ign = {".venv", "__pycache__", "backups", ".git", "node_modules"}
segredo = {".senha-banco-teste", "chave-gemini.txt"}
leia = """BACKUP DO STUDYFLOW

codigo/   o site, a API (Python) e as configuracoes do servidor
banco.sql copia COMPLETA do banco (as senhas vao embaralhadas, com argon2)

Guarde somente em repositorio PRIVADO: o banco tem nomes e dados das contas.

Para restaurar: criar um banco PostgreSQL 16 vazio e rodar
  psql -d studyflow -f banco.sql
As senhas das contas continuam as mesmas.
"""
pwteste = (R / "servidor/api/.senha-banco-teste").read_text().strip().encode()
n = 0
with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as f:
    f.writestr("LEIA-ME.txt", leia); f.writestr("banco.sql", sql)
    for p in R.rglob("*"):
        rel = p.relative_to(R)
        if not p.is_file() or ign & set(rel.parts) or p.name in segredo or p.name.startswith("."):
            continue
        b = p.read_bytes()
        assert pwteste not in b, p
        for pad in (rb"-----BEGIN [A-Z ]*PRIVATE KEY", rb"AIza[0-9A-Za-z_-]{30}", rb"@gmail\.com"):
            if re.search(pad, b): print("ATENCAO", pad, rel)
        f.writestr("codigo/" + rel.as_posix(), b); n += 1
print(z, z.stat().st_size, n, cont, len(contas)); print(zipfile.ZipFile(z).testzip())
from collections import Counter
print(Counter(x.parts[0] if len(x.parts) > 1 else x.name for x in (Path(i[7:]) for i in zipfile.ZipFile(z).namelist() if i.startswith("codigo/"))))
