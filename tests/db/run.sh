#!/usr/bin/env bash
# Household privacy test against a throwaway local Postgres (no Supabase needed).
#   PGHOST=/tmp PGPORT=5499 PGUSER=postgres tests/db/run.sh
# Applies the repo's SQL in the order it was run on the live database, then households-leak.sql.
# Exits non-zero if any check fails.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=ooth_leak_test
psql -qX -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null
run(){ psql -qX -v ON_ERROR_STOP=1 -d $DB -f "$1" >/dev/null; }
run_sql(){ if [ -f supabase/$1.sql ]; then run supabase/$1.sql; else echo "note: supabase/$1.sql not in this checkout, skipped"; fi; }
run tests/db/supabase-shim.sql
for f in setup plans hidden details taste learn trips progress activities; do run_sql $f; done
run tests/db/seed.sql
for f in households categories onboarding security-dec10 meter-uploads places; do run_sql $f; done
psql -qX -v ON_ERROR_STOP=1 -d $DB -f tests/db/households-leak.sql
echo "PASS: household privacy checks"
