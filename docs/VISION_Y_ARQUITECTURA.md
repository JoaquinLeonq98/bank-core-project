# Visión del software y arquitectura

Este documento resume **qué problema ilustra el proyecto**, **qué piezas lo componen** y **cómo encajan**, en dos niveles: lectura **no técnica** y **técnica**. Para el detalle del flujo batch paso a paso, véase también [FLUJO.md](FLUJO.md).

---

## 1. Enfoque no técnico

### ¿Qué es?

Es una **demostración educativa** de cómo un banco (o sistema financiero) puede combinar **canales modernos** (una aplicación web y una API) con **procesos “clásicos”** que históricamente viven en mainframes: programas que leen y escriben **archivos de datos** en lugar de hablar directamente con bases relacionales en cada movimiento.

Piensa en una **oficina híbrida**: la ventanilla nueva habla con un servidor actual (NestJS), pero las **reglas contables críticas** siguen ejecutándose en un **lote** (`batch`) escrito en COBOL, igual que en muchos cores reales.

### ¿Para qué sirve?

- **Aprender y mostrar en portafolio** la integración entre mundos distintos (HTTP ↔ archivos ↔ COBOL).
- **Probar transferencias** (débitos y créditos) sobre un maestro de cuentas simulado.
- **Dejar rastro** de lo que pasó (historial y exportaciones) para analizar volumetría, errores o patrones (con matices de “demo”, no es un sistema AML/regulatorio real).

### ¿Qué puede hacer un usuario típico?

| Acción | Idea simple |
|--------|-------------|
| Registrarse / iniciar sesión | Acceso con correo y contraseña; la sesión va en cookies seguras gestionadas por Better Auth. |
| Ver cuentas y saldos | Refleja el archivo maestro que actualiza el programa COBOL. |
| Hacer una transferencia | La web pide el movimiento; el sistema lo manda al “batch”; el COBOL decide si es válido y actualiza saldos. |
| Ver historial | Lista de intentos y resultados guardados para consulta. |
| Descargar CSV | Exportar datos para Excel u otras herramientas. |
| Subir un CSV | Varias líneas de movimientos procesadas una tras otra con la misma lógica que una transferencia suelta. |
| Ver gráficos | Resúmenes sobre el historial (rechazos, volumen, actividad por día): útil como **ejemplo** de tablero de riesgo u operaciones. |
| Cierre diario (demo) | Genera un archivo-resumen del día para ilustrar cortes operativos. |

### Limitaciones importantes (honestidad técnica)

- No es un core bancario productivo: **no cumple** normativa, escalabilidad ni seguridad de un entorno real sin trabajo adicional.
- Los datos sensibles, HA, auditoría formal y modelos de fraude **no** están cubiertos como en producción.

---

## 2. Enfoque técnico

### 2.1 Stack y repositorio

| Carpeta / artefacto | Rol |
|---------------------|-----|
| `backend-nest/` | API **NestJS** (HTTP, validación, orquestación, persistencia auxiliar, auth). |
| `frontend/` | **SPA React + Vite + Tailwind**: UI, proxy en desarrollo, cliente Better Auth. |
| `mainframe/` | **Datos y programa batch**: `CUENTAS.DAT`, `TRANS.DAT`, `REPORTE.DAT`, `HISTORIAL.DAT`, `CIERRE_*.DAT`, fuente `BANKBATCH.cbl`, referencia `TRANJOB.jcl`. |
| `scripts/` | `run-job.sh` — simula JOB (compilar/ejecutar COBOL); `dev-local.sh` — arranca API + Vite. |
| `data/` | **`bank-core.sqlite`** — bitácora TypeORM (`transferencias`, etc.). **`auth.sqlite`** — usuarios/sesiones Better Auth (separado). |
| `docker/` | Imagen API (Node + GnuCOBOL + toolchain) y entrypoints para Compose. |

### 2.2 Flujo principal (`POST /transfer`)

1. Cliente autenticado llama al endpoint (guard global excepto rutas públicas de Better Auth y salvo tests).
2. **DTO + ValidationPipe** validan entrada.
3. **TransferService** escribe `mainframe/TRANS.DAT`, ejecuta `scripts/run-job.sh`.
4. El script compila si hace falta y ejecuta **GnuCOBOL** contra `BANKBATCH.cbl`; lectura/escritura de `.DAT`.
5. Nest lee `REPORTE.DAT`, mapea códigos a respuesta JSON.
6. Se persiste la operación en **SQLite negocio** y append opcional a **`HISTORIAL.DAT`** (detalle en [PERSISTENCIA.md](PERSISTENCIA.md)).

### 2.3 Módulos NestJS (mapa mental)

| Módulo | Responsabilidad |
|--------|------------------|
| **DatabaseModule** | TypeORM + entidades (p. ej. `TransferenciaEntity`). |
| **Better Auth (`AuthModule`)** | Sesiones email/contraseña, rate limit, `trustedOrigins`; BD dedicada `auth.sqlite`. |
| **TransferModule** | Tubera principal batch + uso de `TransferService`. |
| **CuentasModule** | Lectura/parsing de `CUENTAS.DAT` → JSON. |
| **HistorialModule** | Consulta bitácora SQLite; filtros; sincronización hacia archivo si aplica. |
| **ReportsModule** | CSV UTF-8 BOM (`cuentas`, `historial`, `combinado`). |
| **BatchModule** | `POST /batch/csv` — parse CSV, una llamada equivalente a transferencia por fila. |
| **AnalyticsModule** | Agregaciones sobre historial para la UI (demo analítica). |
| **CierreModule** | Generación/descarga de archivos de corte diario. |

### 2.4 Frontend

- **Proxy Vite**: `/api/auth` sin rewrite hacia el backend (Better Auth montado en `/api/auth`); resto `/api/*` → rutas Nest sin prefijo `/api`.
- **`credentials: 'include'`** en llamadas API para cookies de sesión.
- Componentes de tablero: transferencias, tablas, exportación, carga CSV, gráficos (**Recharts**), cierre.

### 2.5 Datos y separación de concerns

- **Ledger “legacy”**: `CUENTAS.DAT` gobernado por COBOL.
- **Trazabilidad canal HTTP**: SQLite `bank-core.sqlite` + opcional `HISTORIAL.DAT`.
- **Identidad**: `auth.sqlite` — no mezclar con tablas de negocio.

### 2.6 Seguridad (estado demo vs producción)

En **desarrollo** el proyecto privilegia ergonomía (secretos por defecto, SQLite local). En **producción** deben definirse como mínimo:

- `BETTER_AUTH_SECRET` (alta entropía, ≥32 caracteres).
- `BETTER_AUTH_URL` coherente con la URL pública HTTPS del API.
- `FRONTEND_ORIGINS` acotado a los orígenes reales del SPA.
- HTTPS terminado en proxy; cookies `Secure` en entornos HTTPS.

---

## 3. Lecturas relacionadas

- [README.md](README.md) — índice maestro de esta carpeta y enlaces al PDF/HTML unificado.
- [FLUJO.md](FLUJO.md) — secuencia batch, Docker, validación con `curl`.
- [COBOL_Y_JCL.md](COBOL_Y_JCL.md) — programa y JOB de referencia.
- [PERSISTENCIA.md](PERSISTENCIA.md) — SQLite vs archivos, Postgres opcional.
- [GUIA_DESPLIEGUE_DESARROLLADORES.md](GUIA_DESPLIEGUE_DESARROLLADORES.md) — cómo levantar y desplegar.
- Manual compilado: [pdf/Bank-Core-Project-Documentacion.pdf](pdf/Bank-Core-Project-Documentacion.pdf) (regenerar con `npm run docs:pdf`).
