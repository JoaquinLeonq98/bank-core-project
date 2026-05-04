#!/usr/bin/env bash
# Simula la ejecución de un JOB JCL: compilación condicional del paso COBOL,
# pausa tipo cola batch y ejecución del programa BANKBATCH con cwd en mainframe/
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MF="$ROOT/mainframe"

echo "[JCL-SIM] JOB TRANSBATCH iniciado - $(date -Iseconds)"
echo "[JCL-SIM] STEP COMPILE - verificando modulo COBOL"

mkdir -p "$MF/bin"
if [[ ! -x "$MF/bin/BANKBATCH" ]] || [[ "$MF/BANKBATCH.cbl" -nt "$MF/bin/BANKBATCH" ]]; then
  export CCACHE_DISABLE="${CCACHE_DISABLE:-1}"
  cobc -free -x -O2 -o "$MF/bin/BANKBATCH" "$MF/BANKBATCH.cbl"
  echo "[JCL-SIM] STEP COMPILE - ejecutable generado"
else
  echo "[JCL-SIM] STEP COMPILE - ejecutable vigente, sin recompilar"
fi

echo "[JCL-SIM] STEP WAIT - simulando espera en cola batch..."
sleep 1

echo "[JCL-SIM] STEP GO - ejecutando PGM=BANKBATCH"
tmp_out="$(mktemp "$MF/.bankbatch.out.XXXXXX")"
tmp_cuentas="$(mktemp "$MF/.cuentas.out.XXXXXX")"
trap 'rm -f "$tmp_out" "$tmp_cuentas"' EXIT

(cd "$MF" && {
  sed -n '1p' TRANS.DAT
  sed '/^[[:space:]]*$/d' CUENTAS.DAT | wc -l
  sed '/^[[:space:]]*$/d' CUENTAS.DAT
} | ./bin/BANKBATCH) > "$tmp_out"

sed -n 's/^REPORT|//p' "$tmp_out" > "$MF/REPORTE.DAT"
sed -n 's/^CUENTA|//p' "$tmp_out" > "$tmp_cuentas"
if [[ -s "$tmp_cuentas" ]]; then
  mv "$tmp_cuentas" "$MF/CUENTAS.DAT"
fi

echo "[JCL-SIM] JOB TRANSBATCH finalizado RC=0 - $(date -Iseconds)"
