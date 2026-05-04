#!/usr/bin/env bash
set -euo pipefail

ROOT="${BANK_CORE_ROOT:-/workspace}"
export BANK_CORE_ROOT="$ROOT"

chmod +x "${ROOT}/scripts/run-job.sh" 2>/dev/null || true

cd "${ROOT}/backend-nest"

echo "[entrypoint-api] npm install (deps / cambios de package.json)…"
npm install

echo "[entrypoint-api] NestJS en modo watch (0.0.0.0:${PORT:-3000})…"
exec npm run start:dev
