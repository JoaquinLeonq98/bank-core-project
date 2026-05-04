# Persistencia y bases de datos

La plataforma combina **ficheros planos tipo mainframe** (`.DAT` procesados por COBOL) con una **base relacional moderna** para datos que conviene consultar, filtrar y conservar entre reinicios sin duplicar el rol del ledger legacy.

## Qué está donde

| Almacén | Contenido | Quién escribe | Persistencia |
|--------|-----------|----------------|----------------|
| `mainframe/CUENTAS.DAT` | Maestro de cuentas / saldos | Programa COBOL (`BANKBATCH`) | Archivo en disco (también en volumen Docker junto a `mainframe/`) |
| `mainframe/TRANS.DAT` / `REPORTE.DAT` | Entrada y salida de cada corrida batch | NestJS + COBOL | Por corrida |
| `data/bank-core.sqlite` | Bitácora de intentos de transferencia (auditoría) | NestJS vía TypeORM | Archivo local reemplazable por Postgres en despliegues compartidos |

El **COBOL no accede a la base operacional**: mantiene la separación *canal online → puente → batch legacy*. La base moderna guarda **trazabilidad** de lo que pidió el canal HTTP y qué respondió el batch (incluidos errores como `BATCH_EXEC_ERROR`).

## Perfil local y perfil productivo

- En local, un solo fichero (`bank-core.sqlite`) permite levantar el sistema sin servidor de base de datos adicional.
- En Docker Compose se monta `./data` para conservar la bitácora entre reinicios.
- Para un entorno compartido, la misma capa TypeORM puede evolucionar a PostgreSQL con migraciones versionadas.

Ruta por defecto: `data/bank-core.sqlite` bajo la raíz del repo (`bank-core-project/data/`).  
Override: variable de entorno `SQLITE_DB_PATH` (ruta absoluta recomendada).

> En este repositorio se usa `synchronize: true` para simplificar el arranque local. En un sistema real deberían usarse **migraciones** versionadas.

## Cuándo usar PostgreSQL (recomendación profesional)

Para un entorno **multiusuario**, **concurrencia alta**, backups gestionados o despliegue en la nube, **PostgreSQL** es la opción habitual junto a NestJS:

- Tipos numéricos/decimales más estrictos para dinero (idealmente `NUMERIC`/`DECIMAL`, no `REAL`).
- Roles, réplicas, extensiones (p. ej. `uuid-ossp`), mejor aislamiento transaccional.
- Encaja con Docker (`postgres:16`) o servicios gestionados (RDS, Neon, etc.).

La decisión recomendada para producción sería PostgreSQL, manteniendo el archivo local solo como perfil de desarrollo.

## Docker

El servicio `api` del `docker-compose.yml` monta `./data:/workspace/data` para que el fichero SQLite sobreviva reinicios del contenedor (mientras no borres el directorio en el host).

La imagen incluye herramientas de compilación (`python3`, `make`, `g++`) necesarias para el paquete nativo `better-sqlite3`.

## Tabla actual

- **`transferencias`**: columnas `id` (UUID), `createdAt`, `cuentaSolicitada`, `tipo`, `monto`, `resultadoBatch`, `saldoReportado`.

La API expone el contenido con `GET /historial?limite=…&desde=YYYY-MM-DD&hasta=YYYY-MM-DD`.

## Próximas mejoras

1. Sustituir `synchronize` por **migraciones TypeORM** y documentar el flujo `migration:run`.
2. Añadir un diagrama ER en `docs/` (PNG o Mermaid).
3. Rama o apartado “Producción”: mismo código con `DATABASE_URL` → Postgres y perfil Docker `postgres`.
