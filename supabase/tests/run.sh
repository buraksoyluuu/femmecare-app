#!/usr/bin/env bash
# Yerel Postgres 16'da tüm migration'ları + testleri çalıştırır: supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB=fc_test_$$
PSQL="psql -X -v ON_ERROR_STOP=1 -q"
dropdb --if-exists "$DB" 2>/dev/null || true
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT
$PSQL -d "$DB" -f tests/stub.sql >/dev/null
for f in migrations/*.sql; do $PSQL -d "$DB" -f "$f" >/dev/null; done
for t in tests/*_test.sql; do echo "== $t"; $PSQL -d "$DB" -f "$t"; done
