# StudyFlow — envia o site para a VPS (gabrielcaio.tech)
#
# Uso (no PowerShell, nesta pasta):   .\publicar.ps1
#
# Envia só o que o site precisa (páginas .html e as pastas assets, css,
# data, js e vendor). Ficam de fora: TAREFAS.md, servidor.py, launch.json
# e as imagens de referência do Figma.
# A versão anterior fica guardada no servidor em /var/www/studyflow-anterior
# (para voltar: .\publicar.ps1 -Voltar).

param([switch]$Voltar)

$ErrorActionPreference = "Stop"
$chave   = Join-Path $env:USERPROFILE ".ssh\studyflow_vps"
$destino = "root@189.24.34.21"
$site    = Join-Path $PSScriptRoot "..\StudyFlow-2.0-main\StudyFlow-main"

if ($Voltar) {
    ssh -i $chave -o BatchMode=yes $destino "test -d /var/www/studyflow-anterior && rm -rf /var/www/studyflow-desfeito && mv /var/www/studyflow /var/www/studyflow-desfeito && mv /var/www/studyflow-anterior /var/www/studyflow && mv /var/www/studyflow-desfeito /var/www/studyflow-anterior && echo 'Voltou para a versao anterior.'"
    exit $LASTEXITCODE
}

$pacote = Join-Path $env:TEMP "studyflow-site.tar.gz"
Push-Location $site
try {
    $itens = @(Get-ChildItem -File -Filter *.html | ForEach-Object { $_.Name }) + @(@("assets", "css", "data", "js", "vendor") | Where-Object { Test-Path $_ })
    tar -czf $pacote @itens
    if ($LASTEXITCODE -ne 0) { throw "Falha ao empacotar o site." }
} finally { Pop-Location }

scp -q -i $chave -o BatchMode=yes $pacote "${destino}:/tmp/studyflow-site.tar.gz"
if ($LASTEXITCODE -ne 0) { throw "Falha ao enviar para a VPS." }

$remoto = "set -e; rm -rf /var/www/studyflow-novo; mkdir -p /var/www/studyflow-novo; " +
          "tar -xzf /tmp/studyflow-site.tar.gz -C /var/www/studyflow-novo; " +
          "chown -R root:root /var/www/studyflow-novo; chmod -R u=rwX,go=rX /var/www/studyflow-novo; " +
          "rm -rf /var/www/studyflow-anterior; if [ -d /var/www/studyflow ]; then mv /var/www/studyflow /var/www/studyflow-anterior; fi; " +
          "mv /var/www/studyflow-novo /var/www/studyflow; rm -f /tmp/studyflow-site.tar.gz; " +
          "echo Publicado: `$(find /var/www/studyflow -type f | wc -l) arquivos."
ssh -i $chave -o BatchMode=yes $destino $remoto
Remove-Item $pacote -ErrorAction SilentlyContinue
