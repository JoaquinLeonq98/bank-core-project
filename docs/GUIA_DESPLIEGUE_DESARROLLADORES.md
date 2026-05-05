# Guía para desarrolladores: entorno local y despliegue

Objetivo: que cualquier desarrollador pueda **instalar**, **ejecutar** y **publicar** el proyecto con pasos claros y variables documentadas.

---

## 1. Prerrequisitos

### 1.1 Local (fuera de Docker)

| Requisito | Uso |
|-----------|-----|
| **Node.js 18+** (recomendado 22 LTS) | NestJS y Vite. |
| **npm** | Gestión de dependencias. |
| **Bash** | Scripts `run-job.sh`, `dev-local.sh`. |
| **GnuCOBOL (`cobc`)** | Compilar y ejecutar `BANKBATCH.cbl`. |
| **Toolchain nativa** (`python3`, `make`, `g++` en Linux) | Compilar el addon **`better-sqlite3`**. |

### 1.2 Solo Docker

- **Docker** + **Docker Compose** v2.
- En la imagen del API ya vienen GnuCOBOL y la toolchain; no hace falta instalar `cobc` en el host.

---

## 2. Obtener el código e instalar dependencias

```bash
git clone <url-del-repo>
cd bank-core-project
```

Instalar dependencias de backend y frontend (el `package.json` de la raíz solo agrupa scripts):

```bash
npm run install:all
```

Equivalente manual:

```bash
(cd backend-nest && npm install)
(cd frontend && npm install)
```

---

## 3. Primera configuración (obligatoria antes de usar auth)

Better Auth guarda usuarios en **`data/auth.sqlite`**. Crea el esquema una vez:

```bash
cd backend-nest
npm run auth:migrate
```

Si necesitas **eliminar un usuario** para reutilizar un correo:

```bash
cd backend-nest
npm run auth:delete-user -- correo@ejemplo.com
# o vaciar toda la auth en desarrollo:
npm run auth:delete-user -- --all
```

---

## 4. Ejecutar en local (sin Docker)

### 4.1 Una terminal (recomendado)

Desde la **raíz del repo**:

```bash
npm run dev
```

Esto ejecuta `scripts/dev-local.sh`: levanta Nest en **3000**, espera el puerto y arranca Vite en **5173**. Al cerrar (Ctrl+C) intenta detener el proceso del API.

### 4.2 Dos terminales

```bash
# Terminal 1
cd backend-nest && npm run start:dev

# Terminal 2
cd frontend && npm run dev
```

**Importante:** si solo corres Vite sin el API en `:3000`, las peticiones al proxy fallarán (`ECONNREFUSED`).

### 4.3 URLs

- UI: `http://localhost:5173`
- API: `http://localhost:3000`

### 4.4 Variables de entorno útiles (backend)

Defínelas en el shell o en un `.env` cargado por Nest si lo configuráis (el proyecto puede leer `process.env` estándar).

| Variable | Descripción |
|----------|-------------|
| `PORT` | Puerto HTTP (default **3000**). |
| `BANK_CORE_ROOT` | Raíz del repo si el `cwd` del proceso no es `backend-nest/` (Docker usa `/workspace`). |
| `FRONTEND_ORIGINS` | Orígenes CORS separados por comas (default incluye `localhost:5173`). |
| `BETTER_AUTH_SECRET` | Secreto firmado sesiones (**≥32 caracteres**). En `NODE_ENV=production` es **obligatorio**. |
| `BETTER_AUTH_URL` | URL pública base del API (ej. `http://localhost:3000` en local). |
| `SQLITE_DB_PATH` | Ruta alternativa a `data/bank-core.sqlite`. |
| `E2E_NO_AUTH` | `true` solo para tests e2e (desactiva guard global simulado). |

### 4.5 Frontend en desarrollo

No suele hacer falta `.env`: el proxy está en `frontend/vite.config.ts`.

Opcional: `API_PROXY_TARGET` si el API no está en `http://localhost:3000` (por ejemplo otro host/puerto).

Plantilla para **build estático / preview**: copiar `frontend/.env.example` → `frontend/.env` y ajustar `VITE_API_URL`.

---

## 5. Docker Compose (desarrollo con hot reload)

Desde la raíz:

```bash
docker compose up --build
```

- Servicio **`api`**: `npm install` + `npm run start:dev`; monta `backend-nest/`, `mainframe/`, `scripts/`, `data/`.
- Servicio **`web`**: `npm install` + `vite dev --host 0.0.0.0`; variable **`API_PROXY_TARGET=http://api:3000`**.

Volúmenes `*_node_modules` evitan pisar dependencias del contenedor.

Entorno típico expuesto en `docker-compose.yml`:

- `BANK_CORE_ROOT=/workspace`
- `BETTER_AUTH_URL=http://localhost:3000` (coherente con el navegador en el host)

Tras el primer arranque, ejecutar migración de auth **dentro del contenedor** si hace falta:

```bash
docker compose exec api bash -lc 'cd /workspace/backend-nest && npm run auth:migrate'
```

---

## 6. Build de producción (orientación)

Este repo está pensado como **demo/portafolio**. Un despliegue mínimo razonable:

### 6.1 Backend

```bash
cd backend-nest
npm ci
npm run build
npm run start:prod
```

Requisitos en el servidor: **Node**, **GnuCOBOL**, **Bash**, toolchain para `better-sqlite3` si compiláis en máquina (o usáis binarios prebuild compatibles).

Variables **imprescindibles** en producción:

- `NODE_ENV=production`
- `BETTER_AUTH_SECRET` (fuerte, rotación según política)
- `BETTER_AUTH_URL` (URL HTTPS pública del API)
- `FRONTEND_ORIGINS` (solo dominios del SPA)

Persistencia: montar volumen o disco para **`data/`** (ambos SQLite) y **`mainframe/`** (`.DAT` y binarios compilados).

### 6.2 Frontend

```bash
cd frontend
cp .env.example .env   # editar VITE_API_URL → URL base del API en producción
npm ci
npm run build
```

Servir `frontend/dist/` con nginx, S3+CloudFront, etc.

**CORS y cookies:** el SPA debe estar en un origen declarado en `FRONTEND_ORIGINS`; las peticiones deben usar `credentials: 'include'` (ya en `src/lib/api.ts`). Si el front y el API están en **dominios distintos**, revisá políticas SameSite y la configuración del cliente Better Auth (puede requerir `baseURL` explícito hacia el API — consultad la documentación de Better Auth para SPA + API cross-site).

### 6.3 Reverse proxy

Buenas prácticas: TLS en nginx/Caddy/Traefik, cabeceras de seguridad, límites de tamaño para uploads (`/batch/csv`), y timeouts acordes a la ejecución del batch COBOL.

---

## 7. Checklist rápido antes de compartir el entorno

- [ ] `npm run install:all` sin errores.
- [ ] `cobc --version` en local (o Docker construido correctamente).
- [ ] `npm run auth:migrate` ejecutado al menos una vez.
- [ ] `npm run dev` o Compose: UI abre y permite registro/login.
- [ ] Una transferencia de prueba actualiza cuentas o devuelve error coherente.

---

## 8. Manual unificado (HTML / PDF)

Para empaquetar **todos** los `.md` de `docs/` en un solo archivo:

```bash
npm run docs:pdf
```

(o `bash scripts/build-docs-pdf.sh`). Requiere **Pandoc** y **Chrome** o **Chromium** en PATH (variable opcional `CHROME_BIN`). Salida en `docs/pdf/` — véase [pdf/README.md](pdf/README.md).

## 9. Documentación adicional en el repo

| Documento | Contenido |
|-----------|-----------|
| [README.md](../README.md) | Resumen, tabla de rutas API, requisitos. |
| [docs/README.md](README.md) | Índice maestro de la carpeta `docs/`. |
| [VISION_Y_ARQUITECTURA.md](VISION_Y_ARQUITECTURA.md) | Qué es el software (no técnico + técnico). |
| [FLUJO.md](FLUJO.md) | Diagrama y pasos del batch. |
| [COBOL_Y_JCL.md](COBOL_Y_JCL.md) | Programa y JOB. |
| [PERSISTENCIA.md](PERSISTENCIA.md) | SQLite y archivos. |

---

## 10. Problemas frecuentes

| Síntoma | Qué revisar |
|---------|-------------|
| `ECONNREFUSED` en el navegador | Que Nest esté en marcha en el puerto esperado y que el proxy apunte bien (`API_PROXY_TARGET` en Docker). |
| Error al compilar `better-sqlite3` | Toolchain C++ / usar Node compatible con los prebuilds o compilar en Docker. |
| Login no mantiene sesión | Mismo sitio/proxy, `credentials: 'include'`, `FRONTEND_ORIGINS` y cookies bloqueadas por el navegador. |
| Better Auth 500 en producción | `BETTER_AUTH_SECRET` y `BETTER_AUTH_URL` definidos y HTTPS coherente. |
| Batch no corre | Permisos de `scripts/run-job.sh`, presencia de `cobc`, rutas `BANK_CORE_ROOT`. |
