# Flujo del «core bancario» híbrido

Este documento resume cómo circula la información entre NestJS y el lote COBOL, cómo se ejecuta localmente el flujo batch y cómo comprobar que los archivos operativos y la bitácora quedan sincronizados.

## Flujo de información

1. **Cliente HTTP** envía `POST /transfer` al backend NestJS con `cuenta`, `tipo` (`DEBITO` \| `CREDITO`) y `monto`.
2. **Validación**: `class-validator` garantiza reglas de negocio básicas antes de tocar el sistema legacy (monto positivo, tipo permitido, cuenta no vacía).
3. **Puente de archivos**: el servicio escribe una única línea en `mainframe/TRANS.DAT` con el formato `cuenta|tipo|monto` (dos decimales). Este archivo es el analog del dataset de entrada que en MVS referenciaría el DD `TRANS` del JCL.
4. **Orquestación**: se ejecuta `scripts/run-job.sh`, que modela un JOB:
   - paso de compilación condicional del programa COBOL (`BANKBATCH.cbl` → `mainframe/bin/BANKBATCH`);
   - pausa con `sleep` para simular espera en cola;
   - ejecución del binario con directorio de trabajo `mainframe/`, de modo que los `ASSIGN TO "TRANS.DAT"` resuelvan igual que en un entorno batch real.
5. **Procesamiento legacy**: `BANKBATCH` lee `CUENTAS.DAT`, valida existencia y fondos (en débitos), aplica la regla contable y reescribe `CUENTAS.DAT` solo si la operación es válida.
6. **Resultado**: se genera `REPORTE.DAT` (`cuenta|status|saldo_final`). NestJS lee ese archivo y traduce `status` y saldo a una respuesta JSON con `status`, `saldoActualizado` y `mensaje` legible.
7. **Bitácora operacional**: NestJS persiste cada intento en la tabla `transferencias` con marca de tiempo, datos solicitados y resultado (`OK`, errores COBOL o códigos como `BATCH_EXEC_ERROR`). Además hace **append** de la misma operación en `mainframe/HISTORIAL.DAT` (histórico en PS, acumulativo). El COBOL **no** toca la base de datos; separa el ledger legacy (`.DAT`) de la trazabilidad del canal HTTP. Detalle en [PERSISTENCIA.md](PERSISTENCIA.md).

```mermaid
sequenceDiagram
    participant C as Cliente
    participant N as NestJS
    participant F as Archivos .DAT
    participant J as run-job.sh
    participant B as BANKBATCH COBOL

    C->>N: POST /transfer
    N->>N: Validación DTO
    N->>F: escribe TRANS.DAT
    N->>J: exec script bash
    J->>B: compila si aplica + ejecuta
    B->>F: lee TRANS / CUENTAS
    B->>F: escribe CUENTAS / REPORTE
    J-->>N: RC 0
    N->>F: lee REPORTE.DAT
    N->>N: INSERT bitácora + append HISTORIAL.DAT
    N-->>C: JSON resultado
```

## Corte / cierre diario

- **`POST /cierre`** (body opcional `{ "fecha": "YYYY-MM-DD" }`, por defecto el día **UTC** actual) genera `mainframe/CIERRE_YYYYMMDD.DAT`: resumen de movimientos de bitácora en ese día, totales por `resultadoBatch`, suma de saldos del maestro al instante y listado detallado. Útil para conciliación y archivo operativo tipo corte de fin de día (el rango horario es **UTC**; ajústalo en operación real si tu banco usa otra zona).
- **`GET /cierre/archivo?fecha=YYYY-MM-DD`** descarga ese dataset si ya fue generado.
- En la UI, la sección **“Corte / cierre diario”** (panel de exportación) enlaza ambas acciones.

## Interfaz web (`frontend/`)

La aplicación React permite **ver el maestro** (`GET /cuentas`), **lanzar transferencias** y leer el resultado sin usar `curl`.

- En desarrollo, Vite proxifica `GET /api/cuentas`, `GET /api/historial` y `POST /api/transfer` hacia NestJS (véase `frontend/vite.config.ts` y la variable `API_PROXY_TARGET` para Docker).
- Para un build estático (`npm run build`) sirviendo solo los archivos `dist/`, define `VITE_API_URL` apuntando al backend (plantilla en `frontend/.env.example`).
- Tras cada intento de transferencia que llega al backend (éxito o error batch), el panel de historial puede refrescar `GET /historial` y la tabla de cuentas refleja cambios en `CUENTAS.DAT` cuando COBOL aplicó el movimiento.

## Docker Compose (desarrollo con recarga)

En la raíz del repo, `docker-compose.yml` levanta:

- **`api`**: imagen con Node + **GnuCOBOL** + Bash + toolchain (`python3`, `make`, `g++`) para compilar `better-sqlite3`; monta `backend-nest/`, `mainframe/`, `scripts/` y **`./data`** (persistencia de `bank-core.sqlite`). Ejecuta `docker/entrypoint-api.sh` (`npm install` + `npm run start:dev`). Los cambios en TypeScript o en `BANKBATCH.cbl` se ven al guardar: Nest recarga el proceso y el siguiente batch recompila COBOL si el `.cbl` cambió.
- **`web`**: `node:bookworm-slim` con `frontend/` montado; ejecuta `docker/entrypoint-web.sh` (`npm install` + `vite dev`). Variable **`API_PROXY_TARGET=http://api:3000`** para que el proxy `/api` alcance el servicio por DNS interno.

Volúmenes nombrados (`*_node_modules`) evitan que el `node_modules` vacío del host pise las dependencias instaladas dentro del contenedor. **Cada arranque** corre `npm install` para recoger cambios en `package.json` / lockfile (trade-off a favor de mantener el entorno coherente tras pulls).

```bash
docker compose up --build
```

UI: `http://localhost:5173` · API: `http://localhost:3000`.

Relación entre **COBOL** y **JCL**: **[docs/COBOL_Y_JCL.md](COBOL_Y_JCL.md)**.

## Cómo se simula el mainframe

En un IBM Z real, el **JCL** (`mainframe/TRANJOB.jcl`) describiría pasos `EXEC PGM=BANKBATCH` y los **DD** apuntarían a datasets catalogados. Aquí:

- **Hercules / MVS** no es obligatorio para demostrar la integración: los datasets se representan como **archivos secuenciales** en `mainframe/`.
- El script **reproduce la semántica del JOB**: preparación, compilación del programa y ejecución con ficheros locales.
- El programa fuente COBOL es el mismo tipo de artefacto que subirías al mainframe; solo cambia el compilador (GnuCOBOL en Linux frente al compilador IBM en z/OS).

Para acercarte a un entorno real, puedes trasladar `TRANJOB.jcl` a Hercules sustituyendo los nombres `DSN=` por tus datasets PS y compilando `BANKBATCH` en una `LOADLIB`.

## Cómo validar que funciona

### Prerrequisitos

- Node.js y `npm` en `backend-nest/`.
- `cobc` (GnuCOBOL) y `bash` disponibles en el PATH.

### Arranque del backend

```bash
cd backend-nest
npm install
npm run start:dev
```

### Casos de ejemplo (curl)

**Saldo suficiente (débito)**

```bash
curl -s -X POST http://localhost:3000/transfer \
  -H 'Content-Type: application/json' \
  -d '{"cuenta":"0012345678","tipo":"DEBITO","monto":100}'
```

Esperado: `status` `OK` y `saldoActualizado` coherente con el débito sobre `CUENTAS.DAT`.

**Saldo insuficiente**

```bash
curl -s -X POST http://localhost:3000/transfer \
  -H 'Content-Type: application/json' \
  -d '{"cuenta":"0098765432","tipo":"DEBITO","monto":500}'
```

Esperado: `ERROR_INSUFICIENTE`, saldo igual al actual sin mutar el maestro.

**Cuenta inexistente**

```bash
curl -s -X POST http://localhost:3000/transfer \
  -H 'Content-Type: application/json' \
  -d '{"cuenta":"9999999999","tipo":"CREDITO","monto":10}'
```

Esperado: `ERROR_NO_EXISTE`, saldo `0` en la respuesta numérica.

### Restaurar datos semilla

Los tests manuales modifican `CUENTAS.DAT`. Para volver al estado inicial del repo, recupera la copia versionada (`git checkout -- mainframe/CUENTAS.DAT`) o conserva una copia local del fichero semilla.

### Variable opcional `BANK_CORE_ROOT`

Si ejecutas el backend con un `cwd` distinto de `backend-nest/`, exporta la ruta absoluta del repo:

```bash
export BANK_CORE_ROOT=/ruta/a/bank-core-project
```

### Tests automatizados de validación

```bash
cd backend-nest
npm run test:e2e
```

Las pruebas e2e levantan un entorno temporal, copian los archivos `.DAT`, ejecutan transferencias reales contra el batch y verifican que `TRANS.DAT`, `REPORTE.DAT`, `CUENTAS.DAT` y la bitácora queden consistentes sin alterar los datos locales del desarrollador.
