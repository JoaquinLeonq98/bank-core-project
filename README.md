# Bank Core Project — integración operativa NestJS ↔ COBOL batch

Plataforma de referencia para un **core bancario híbrido**: un backend NestJS recibe operaciones, las entrega a un **batch COBOL** orquestado mediante un **script tipo JCL**, actualiza archivos planos tipo mainframe y conserva una bitácora consultable para auditoría operativa.

**Para nuevos desarrolladores:** visión del producto (lenguaje no técnico + técnico) → **[docs/VISION_Y_ARQUITECTURA.md](docs/VISION_Y_ARQUITECTURA.md)** · instalación, variables y despliegue → **[docs/GUIA_DESPLIEGUE_DESARROLLADORES.md](docs/GUIA_DESPLIEGUE_DESARROLLADORES.md)** · **índice de toda la documentación** → **[docs/README.md](docs/README.md)** · manual unificado en PDF → **[docs/pdf/Bank-Core-Project-Documentacion.pdf](docs/pdf/Bank-Core-Project-Documentacion.pdf)**.

## Estructura

- `backend-nest/` — API NestJS (`POST /transfer`, `GET /cuentas`, `GET /historial`).
- `frontend/` — SPA React + Vite + Tailwind para probar el flujo desde el navegador.
- `mainframe/` — `TRANS.DAT`, `CUENTAS.DAT`, `REPORTE.DAT`, `HISTORIAL.DAT` (append), `CIERRE_*.DAT` (cortes), `BANKBATCH.cbl`, `TRANJOB.jcl`.
- `data/` — base operacional local `bank-core.sqlite` (bitácora; ignorada en git salvo `.gitkeep`).
- `scripts/` — `run-job.sh` simula el JOB batch; `dev-local.sh` arranca API + Vite en local.
- `docker/` — Dockerfile API + entrypoints usados por Compose.
- `docs/` — **[README.md](docs/README.md)** (índice), **[VISION_Y_ARQUITECTURA.md](docs/VISION_Y_ARQUITECTURA.md)**, **[GUIA_DESPLIEGUE_DESARROLLADORES.md](docs/GUIA_DESPLIEGUE_DESARROLLADORES.md)**, **[FLUJO.md](docs/FLUJO.md)**, **[COBOL_Y_JCL.md](docs/COBOL_Y_JCL.md)**, **[PERSISTENCIA.md](docs/PERSISTENCIA.md)**; manual PDF/HTML en **[docs/pdf/](docs/pdf/)** (`npm run docs:pdf`).

## Inicio rápido

**Recomendado — una sola terminal (API + Vite)**

Desde la raíz del repo: instala dependencias de ambos proyectos una vez (`npm run install:all`) y después:

```bash
npm run install:all && npm run dev
```

(No hace falta `npm install` en la raíz: el `package.json` del repo solo define scripts; las dependencias están en `backend-nest/` y `frontend/`.)

Arranca NestJS en el puerto **3000** y Vite en **5173**. Si sólo ejecutas `npm run dev` dentro de `frontend/`, las peticiones a `/api/*` fallan con `ECONNREFUSED` porque **no hay nada escuchando en `:3000`**.

**Dos terminales (equivalente)**

```bash
# Terminal 1
cd backend-nest && npm install && npm run start:dev

# Terminal 2
cd frontend && npm install && npm run dev
```

Abre la URL que muestra Vite (normalmente `http://localhost:5173`). El proxy reenvía `/api/auth/*` tal cual al Nest (Better Auth) y el resto de `/api/*` sin el prefijo `/api` hacia Nest (`API_PROXY_TARGET` lo ajusta dentro de Docker).

**Autenticación:** Better Auth en `/api/auth` con SQLite dedicado `data/auth.sqlite`. En producción define `BETTER_AUTH_SECRET` (≥32 caracteres de alta entropía) y `BETTER_AUTH_URL` con la URL pública del API (HTTPS). El front debe usar `credentials: 'include'` en las llamadas al API (ya aplicado en `frontend/src/lib/api.ts`). Primera vez en local: desde `backend-nest/` ejecuta `npm run auth:migrate` para aplicar el esquema de usuarios/sesiones.

Documentación del flujo y validación: **[docs/FLUJO.md](docs/FLUJO.md)**. Relación **COBOL ↔ JCL**: **[docs/COBOL_Y_JCL.md](docs/COBOL_Y_JCL.md)**. **Persistencia local / Postgres**: **[docs/PERSISTENCIA.md](docs/PERSISTENCIA.md)**.

## Docker Compose (dev con hot reload)

```bash
docker compose up --build
```

Detalle en [docs/FLUJO.md](docs/FLUJO.md#docker-compose-desarrollo-con-recarga). Cada arranque ejecuta `npm install` en `api` y `web` para mantener dependencias al día tras cambios en los lockfiles; el código sigue montado por volumen para recarga en vivo.

## API útil

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/cuentas` | Lee y parsea `CUENTAS.DAT` (titular y saldo). |
| GET | `/historial?limite=80&desde=YYYY-MM-DD&hasta=YYYY-MM-DD` | Bitácora operacional con filtros por fecha. |
| POST | `/historial/sincronizar-archivo` | Reescribe `mainframe/HISTORIAL.DAT` con todos los registros de la bitácora SQLite. |
| POST | `/transfer` | Escribe `TRANS.DAT`, ejecuta batch y devuelve `REPORTE.DAT` como JSON. |
| — | `/api/auth/*` | Better Auth (registro, sesión por cookie HTTP-only). |
| GET | `/reports/export/*.csv` | Exportación UTF-8 BOM (cuentas, historial, combinado). |
| POST | `/batch/csv` | Carga CSV (`cuenta,tipo,monto`) procesada fila a fila por el mismo batch. |
| POST | `/cierre` | Body opcional `{ "fecha": "YYYY-MM-DD" }` — genera `mainframe/CIERRE_YYYYMMDD.DAT` (corte diario UTC). |
| GET | `/cierre/archivo?fecha=YYYY-MM-DD` | Descarga el archivo de cierre generado. |

CORS permite por defecto `http://localhost:5173`. Lista separada por comas en `FRONTEND_ORIGINS` si despliegas el front en otro host.

## Requisitos

- Node.js 18+
- GnuCOBOL (`cobc`) y Bash (en local; la imagen Docker del API también lo instala)
- Herramientas de compilación C++ para `better-sqlite3` en local (`python3`, `make`, `g++` en Linux; en macOS Xcode CLI tools). En Docker ya están en la imagen del API.
