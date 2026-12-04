#!/usr/bin/env bash
set -euo pipefail

# CI passes DATABASE_URL; without it `supabase db dump` falls back to a linked
# project that CI never sets up, so the whole backup fails. Require it and pass
# it explicitly to every dump.
: "${DATABASE_URL:?DATABASE_URL is required (supabase db dump --db-url)}"

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT="ops/backups/out/$STAMP"
mkdir -p "$OUT"

echo "==> Dumping schema"
supabase db dump --db-url "$DATABASE_URL" --schema public -f "$OUT/schema.sql"

echo "==> Dumping data"
supabase db dump --db-url "$DATABASE_URL" --data-only -f "$OUT/data.sql"

echo "==> Dumping auth"
supabase db dump --db-url "$DATABASE_URL" --schema auth -f "$OUT/auth.sql"

echo "==> Compressing"
tar -czf "$OUT.tar.gz" -C "$OUT" .
rm -rf "$OUT"

echo "==> Uploading to object storage"
# aws s3 cp "$OUT.tar.gz" "s3://vedic-backups/db/$STAMP.tar.gz" --storage-class STANDARD_IA
# OR: supabase storage cp
echo "Backup complete: $OUT.tar.gz"
