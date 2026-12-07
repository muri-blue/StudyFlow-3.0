# StudyFlow — envia a API (pasta servidor/api) para a VPS
#
# Uso (no PowerShell, nesta pasta):   .\publicar-api.ps1
#
# 1. copia o código para /opt/studyflow/api (sem .venv, senha de teste, chave da IA e arquivos dev*)
# 2. instala/atualiza as bibliotecas (só se o requirements.txt mudou)
# 3. aplica as migrações novas no banco REAL (studyflow)
# 4. reinicia o serviço e confere https://gabrielcaio.tech/api/saude
# A versão anterior do código fica em /opt/studyflow/api-anterior.

$ErrorActionPreference = "Stop"
$chave   = Join-Path $env:USERPROFILE ".ssh\studyflow_vps"
$destino = "root@189.24.34.21"
$api     = Join-Path $PSScriptRoot "api"

$pacote = Join-Path $env:TEMP "studyflow-api.tar.gz"
Push-Location $api
try {
    $itens = @(Get-ChildItem -File -Filter *.py | Where-Object { $_.Name -notlike "dev*" } | ForEach-Object { $_.Name }) + @("requirements.txt", "migracoes")
    tar -czf $pacote @itens
    if ($LASTEXITCODE -ne 0) { throw "Falha ao empacotar a API." }
} finally { Pop-Location }

scp -q -i $chave -o BatchMode=yes $pacote (Join-Path $PSScriptRoot "studyflow-api.service") "${destino}:/tmp/"
if ($LASTEXITCODE -ne 0) { throw "Falha ao enviar para a VPS." }

$remoto = @'
:
set -e
cd /opt/studyflow
rm -rf api-novo && mkdir api-novo
tar -xzf /tmp/studyflow-api.tar.gz -C api-novo
chown -R root:studyflow api-novo && chmod -R u=rwX,g=rX,o= api-novo
if [ ! -x venv/bin/python ]; then python3 -m venv venv; fi
if ! cmp -s api-novo/requirements.txt api/requirements.txt 2>/dev/null; then
  venv/bin/pip install -q --disable-pip-version-check -r api-novo/requirements.txt
fi
chown -R root:studyflow venv && chmod -R o= venv
rm -rf api-anterior; if [ -d api ]; then mv api api-anterior; fi
mv api-novo api
install -m 644 /tmp/studyflow-api.service /etc/systemd/system/studyflow-api.service
rm -f /tmp/studyflow-api.tar.gz /tmp/studyflow-api.service
cd /opt/studyflow/api
sudo -u studyflow env STUDYFLOW_BANCO=dbname=studyflow /opt/studyflow/venv/bin/python migrar.py
systemctl daemon-reload
systemctl enable -q studyflow-api
systemctl restart studyflow-api
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS http://127.0.0.1:8000/api/saude; then echo; exit 0; fi
  sleep 1
done
echo "A API nao respondeu. Ultimas linhas do registro:"
journalctl -u studyflow-api -n 30 --no-pager
exit 1
'@
$remoto.Replace("`r", "") | ssh -i $chave -o BatchMode=yes $destino "tr -d '\r' | bash -s"
if ($LASTEXITCODE -ne 0) { throw "A publicação da API falhou (ver mensagens acima)." }
Remove-Item $pacote -ErrorAction SilentlyContinue
