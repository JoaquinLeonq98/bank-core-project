# Índice de documentación — Bank Core Project

Bienvenida al material de **referencia** del repo: visión del producto, cómo levantarlo y detalle del batch legacy.

## Empieza aquí

| Documento | Contenido |
|-----------|-----------|
| **[VISION_Y_ARQUITECTURA.md](VISION_Y_ARQUITECTURA.md)** | Qué hace el software (lectura **no técnica** y **técnica**), piezas del repo y roles de cada módulo. |
| **[GUIA_DESPLIEGUE_DESARROLLADORES.md](GUIA_DESPLIEGUE_DESARROLLADORES.md)** | Instalación local, Docker Compose, variables de entorno, build de producción y problemas frecuentes. |

## Profundizar en el batch y los datos

| Documento | Contenido |
|-----------|-----------|
| **[FLUJO.md](FLUJO.md)** | Secuencia NestJS ↔ archivos ↔ COBOL, Docker, ejemplos `curl`, cierre diario. |
| **[COBOL_Y_JCL.md](COBOL_Y_JCL.md)** | Relación entre `BANKBATCH.cbl` y `TRANJOB.jcl`. |
| **[PERSISTENCIA.md](PERSISTENCIA.md)** | SQLite (`bank-core.sqlite`), archivos `.DAT`, opción Postgres. |

## Versión unificada (HTML + PDF)

En **`docs/pdf/`** tienes copias compiladas del manual:

| Archivo | Descripción |
|---------|-------------|
| [Bank-Core-Project-Documentacion.pdf](pdf/Bank-Core-Project-Documentacion.pdf) | Todo el contenido de las guías en un solo PDF. |
| [Bank-Core-Project-Documentacion.html](pdf/Bank-Core-Project-Documentacion.html) | Misma unión en HTML (útil si imprimes desde el navegador). |

Para **regenerar** después de editar los `.md` (requiere **pandoc** y **Google Chrome**, **Chromium** o **chromium-browser** en PATH; opcional `CHROME_BIN`):

```bash
bash scripts/build-docs-pdf.sh
```

Desde la raíz del repo también puedes usar `npm run docs:pdf`. Detalle en [pdf/README.md](pdf/README.md).

## README raíz

La entrada rápida al repo (comandos `npm run dev`, tabla resumida de API) sigue en **[README.md](../README.md)**.
