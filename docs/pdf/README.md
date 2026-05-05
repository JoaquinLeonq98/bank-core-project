# Salidas compiladas del manual

Esta carpeta contiene la documentación **unificada** (los mismos `.md` de `docs/` concatenados):

| Archivo | Rol |
|---------|-----|
| `Bank-Core-Project-Documentacion.html` | Navegable offline; puedes usar «Imprimir → Guardar como PDF» desde el navegador. |
| `Bank-Core-Project-Documentacion.pdf` | PDF generado automáticamente (Chrome/Chromium headless). |
| `print.css` | Estilos incrustados en el HTML por Pandoc. |

## Regenerar

Desde la raíz del repositorio:

```bash
npm run docs:pdf
```

o:

```bash
bash scripts/build-docs-pdf.sh
```

**Requisitos:** [Pandoc](https://pandoc.org/) y un ejecutable **Chrome** o **Chromium** (`google-chrome`, `chromium` o `chromium-browser`). Si el binario tiene otro nombre, exporta `CHROME_BIN=/ruta/al/navegador`.

Sin navegador compatible solo se generará el `.html`.
