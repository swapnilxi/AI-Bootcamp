#!/usr/bin/env bash
set -euo pipefail

# Syncs Prisma Client, local SQLite (dev.db), and Turso schema.
# Usage: ./prisma_patch.sh [--dry-run]

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

DRY_RUN_FLAG=""
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN_FLAG="--dry-run"
fi

echo "==> Generating Prisma Client..."
npx prisma generate

if [[ -z "$DRY_RUN_FLAG" ]]; then
  echo "==> Syncing local SQLite schema (prisma db push)..."
  npx prisma db push --skip-generate
fi

if [[ -f ".env.local" ]] && grep -qE '^TURSO_DATABASE_URL=' ".env.local"; then
  HAS_TURSO=1
elif [[ -f ".env" ]] && grep -qE '^TURSO_DATABASE_URL=' ".env"; then
  HAS_TURSO=1
elif [[ -n "${TURSO_DATABASE_URL:-}" ]]; then
  HAS_TURSO=1
else
  HAS_TURSO=0
fi

if [[ "$HAS_TURSO" -eq 1 ]]; then
  echo "==> Patching Turso schema..."
  npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/turso-patch.ts $DRY_RUN_FLAG
else
  echo "==> TURSO_DATABASE_URL not set; skipping Turso patch."
fi

echo "==> prisma_patch complete."
