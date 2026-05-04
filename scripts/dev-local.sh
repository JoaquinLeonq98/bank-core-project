#!/usr/bin/env bash
# Arranca Nest (puerto 3000) y Vite (5173) para evitar ECONNREFUSED en el proxy.
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cleanup() {
  if [[ -n "${API_PID:-}" ]] && kill -0 "$API_PID" 2>/dev/null; then
    kill "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

echo "[bank-core] Iniciando API NestJS desde backend-nest ..."
cd "$ROOT/backend-nest"
npm run start:dev &
API_PID=$!

# Dar tiempo al listen en :3000 antes de que Vite proxee las peticiones
echo "[bank-core] Esperando puerto 3000 ..."
READY=
for _ in $(seq 1 40); do
  if bash -c "exec 3<>/dev/tcp/127.0.0.1/3000" 2>/dev/null; then
    READY=1
    exec 3>&- 2>/dev/null || true
    break
  fi
  sleep 0.25
done
if [[ -z "$READY" ]]; then
  echo "[bank-core] Aviso: el puerto 3000 no respondió a tiempo. Revisa la consola del API arriba." >&2
fi

echo "[bank-core] Iniciando frontend Vite ..."
cd "$ROOT/frontend"
npm run dev
