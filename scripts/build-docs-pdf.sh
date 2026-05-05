#!/usr/bin/env bash
# Une los Markdown en docs/, genera HTML con pandoc y un PDF vía Chrome/Chromium en modo headless.
# Requisitos: pandoc; google-chrome, chromium o chromium-browser en PATH.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOCS="$ROOT/docs"
OUT_DIR="$DOCS/pdf"
mkdir -p "$OUT_DIR"

OUT_HTML="$OUT_DIR/Bank-Core-Project-Documentacion.html"
OUT_PDF="$OUT_DIR/Bank-Core-Project-Documentacion.pdf"
TMP="$(mktemp --suffix=.md)"
trap 'rm -f "$TMP"' EXIT

resolve_chrome() {
  if [[ -n "${CHROME_BIN:-}" ]] && command -v "$CHROME_BIN" >/dev/null 2>&1; then
    echo "$CHROME_BIN"
    return
  fi
  local c
  for c in google-chrome chromium chromium-browser; do
    if command -v "$c" >/dev/null 2>&1; then
      echo "$c"
      return
    fi
  done
  return 1
}

GEN="$(date -Iseconds)"

{
  cat <<YAML
---
title: Bank Core Project — Documentación
subtitle: Visión, arquitectura, despliegue y batch COBOL
lang: es
author: Documentación del repositorio (demo portafolio)
---
YAML

  echo ""
  echo "*Compilación automática: ${GEN}. La fuente editable está en los archivos \`.md\` bajo \`docs/\`.*"
  echo ""

  FILES=(
    "$DOCS/README.md"
    "$DOCS/VISION_Y_ARQUITECTURA.md"
    "$DOCS/GUIA_DESPLIEGUE_DESARROLLADORES.md"
    "$DOCS/FLUJO.md"
    "$DOCS/COBOL_Y_JCL.md"
    "$DOCS/PERSISTENCIA.md"
  )

  first=true
  for f in "${FILES[@]}"; do
    if [[ ! -f "$f" ]]; then
      echo "[build-docs-pdf] Falta archivo: $f" >&2
      exit 1
    fi
    if [[ "$first" == true ]]; then
      first=false
    else
      echo ""
      echo '<div class="page-break"></div>'
      echo ""
    fi
    cat "$f"
  done
} >"$TMP"

echo "[build-docs-pdf] HTML → $OUT_HTML"
pandoc "$TMP" \
  --standalone \
  --toc \
  --toc-depth=3 \
  --number-sections \
  -f markdown \
  -t html5 \
  --css="$OUT_DIR/print.css" \
  --embed-resources \
  --metadata title="Bank Core Project — Documentación" \
  --metadata lang=es \
  -o "$OUT_HTML"

CHROME="$(resolve_chrome || true)"
if [[ -z "${CHROME:-}" ]]; then
  echo "[build-docs-pdf] No se encontró Chrome/Chromium. Solo se generó HTML."
  echo "[build-docs-pdf] Para PDF: instala Chrome o define CHROME_BIN=/ruta/al/ejecutable"
  exit 0
fi

echo "[build-docs-pdf] PDF (headless $CHROME) → $OUT_PDF"
ABS_HTML="$(realpath "$OUT_HTML")"
if ! "$CHROME" --headless --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="$OUT_PDF" \
  "file://$ABS_HTML" 2>/dev/null; then
  echo "[build-docs-pdf] Falló la impresión a PDF; revisa permisos de $CHROME." >&2
  exit 1
fi

echo "[build-docs-pdf] Listo."
