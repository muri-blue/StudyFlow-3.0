#!/bin/bash
# StudyFlow — cópia de segurança do banco real (roda todo dia pelo studyflow-backup.timer)
# Fica em /usr/local/sbin/studyflow-backup.sh. Guarda os últimos 14 dias em /var/backups/studyflow.
# Para restaurar uma cópia (CUIDADO: substitui o banco):
#   sudo -u postgres pg_restore --clean --if-exists -d studyflow /var/backups/studyflow/ARQUIVO.dump
set -euo pipefail
PASTA=/var/backups/studyflow
mkdir -p "$PASTA"
chown postgres:postgres "$PASTA"
chmod 700 "$PASTA"
ARQ="$PASTA/studyflow-$(date +%Y-%m-%d_%H%M).dump"
sudo -u postgres pg_dump -Fc -d studyflow -f "$ARQ.parcial"
mv "$ARQ.parcial" "$ARQ"
chmod 600 "$ARQ"
# Confere se a cópia pode ser lida
sudo -u postgres pg_restore -l "$ARQ" > /dev/null
find "$PASTA" -name 'studyflow-*.dump' -mtime +14 -delete
echo "Cópia feita: $ARQ ($(du -h "$ARQ" | cut -f1))"
