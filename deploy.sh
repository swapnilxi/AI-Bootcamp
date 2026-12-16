#!/usr/bin/env bash
set -euo pipefail

# Safe deploy script:
#   1. Patches Prisma Client + local/Turso database schemas (./prisma_patch.sh)
#   2. Verifies production build (npm run build)
#   3. Deploys to Vercel (--prod by default, or --preview)
#
# Usage:
#   ./deploy.sh            # production deploy
#   ./deploy.sh --preview  # preview deploy

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

MODE="prod"
if [[ "${1:-}" == "--preview" ]]; then
  MODE="preview"
fi

echo "==> Step 1/3: Patching Prisma & Turso..."
./prisma_patch.sh

echo "==> Step 2/3: Running production build check..."
npm run build

echo "==> Step 3/3: Deploying to Vercel ($MODE)..."
if [[ "$MODE" == "preview" ]]; then
  NO_UPDATE_NOTIFIER=1 vercel deploy --yes
else
  NO_UPDATE_NOTIFIER=1 vercel deploy --prod --yes
fi

echo "==> Deploy complete."
