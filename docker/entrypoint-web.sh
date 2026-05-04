#!/usr/bin/env bash
set -euo pipefail

cd /workspace/frontend

echo "[entrypoint-web] npm install…"
npm install

echo "[entrypoint-web] Vite dev (${API_PROXY_TARGET:-http://localhost:3000})…"
exec npm run dev -- --host 0.0.0.0 --port 5173
