#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 backups/pahinai-YYYYmmdd-HHMMSS.dump"
  exit 1
fi

dump_file="$1"

if [[ ! -f "$dump_file" ]]; then
  echo "Backup not found: ${dump_file}"
  exit 1
fi

docker compose --env-file .env.production -f compose.prod.yaml stop app worker
docker compose --env-file .env.production -f compose.prod.yaml exec -T db \
  sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < "$dump_file"
docker compose --env-file .env.production -f compose.prod.yaml start app worker

echo "Restored from ${dump_file}"
