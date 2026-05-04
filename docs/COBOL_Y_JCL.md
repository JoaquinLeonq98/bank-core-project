# COBOL y JCL: cómo encajan en la arquitectura

En un **IBM z/OS** real, el **JCL** (*Job Control Language*) es el “guión” que le dice al sistema operativo **qué programa ejecutar**, con **qué parámetros**, **qué librerías de carga** usar y **qué ficheros (datasets)** abrir en cada paso. El programa **COBOL** compilado es la “lógica de negocio” batch que corre dentro de ese trabajo.

## Rol del JCL

Un JOB típico declara:

1. **JOB** — nombre del trabajo, clase, notificaciones.
2. **EXEC PGM=…** — programa a ejecutar (equivalente conceptual a `BANKBATCH` aquí).
3. **DD** (*Data Definition*) — **asignación de ficheros**: cada `DD` tiene un nombre lógico (`TRANS`, `CUENTAS`, `REPORT`) que el programa COBOL referencia, y el JCL lo enlaza a un dataset físico en disco o cinta.

En este entorno local, el fichero `mainframe/TRANJOB.jcl` es una **plantilla de referencia**: muestra cómo se verían esos `DD` en MVS/Hercules. **No se ejecuta literalmente en Linux**; su semántica la cumple `scripts/run-job.sh` (preparar entorno, compilar si hace falta, lanzar el programa con ficheros correctos).

## Rol del programa COBOL (`BANKBATCH.cbl`)

El fuente COBOL define:

- **Archivos lógicos** (`SELECT … ASSIGN TO "TRANS.DAT"`) que corresponderían a los `DD` del JCL en mainframe.
- **Reglas de negocio**: validar transacción, buscar cuenta en el maestro, aplicar débito/crédito, impedir saldos negativos, escribir salida.

Es decir: **JCL = orquestación y cableado de datos**; **COBOL = procesamiento**. Ambos “se entienden” porque los **nombres de ficheros y el orden de ejecución** son coherentes: el job ejecuta el `PGM` que espera esos datasets.

## Qué hace `run-job.sh` como sustituto local

1. Simula pasos de JOB (mensajes tipo consola, espera breve).
2. Compila `BANKBATCH.cbl` con **GnuCOBOL** si el fuente cambió (equivalente al paso de compilación/linkedit que harías en z/OS con otros herramientas).
3. Ejecuta el binario con `cwd` en `mainframe/` para que `TRANS.DAT`, `CUENTAS.DAT` y `REPORTE.DAT` coincidan con los `ASSIGN TO` del programa.

Si montás el mismo programa en **Hercules**, el JCL real dispararía el `EXEC PGM=BANKBATCH` y los `DD` apuntarían a tus datasets en lugar de los `.DAT` locales.

## Bitácora operacional

El COBOL **no** escribe la bitácora: una capa **NestJS + TypeORM** persiste cada intento después de invocar el batch y de interpretar `REPORTE.DAT`. Mantiene separados el **ledger batch** (`.DAT`) y la **auditoría del API** (consultable con `GET /historial`). Ver [PERSISTENCIA.md](PERSISTENCIA.md).
