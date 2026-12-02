#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p backups

stamp=$(date +%Y%m%d-%H%M%S)
out="backups/pahinai-${stamp}.dump"

docker compose --env-file .env.production -f compose.prod.yaml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$out"

echo "Wrote ${out}"
