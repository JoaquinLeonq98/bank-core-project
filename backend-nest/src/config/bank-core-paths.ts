import { join } from 'path';

/**
 * Raíz del repo bank-core-project (carpeta que contiene backend-nest/, mainframe/, scripts/).
 * Override con BANK_CORE_ROOT si el proceso arranca con cwd distinto.
 */
export function resolveBankCoreRoot(): string {
  const fromEnv = process.env.BANK_CORE_ROOT?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  return join(process.cwd(), '..');
}

export function mainframeDir(): string {
  return join(resolveBankCoreRoot(), 'mainframe');
}

export function transferDatPath(): string {
  return join(mainframeDir(), 'TRANS.DAT');
}

export function reporteDatPath(): string {
  return join(mainframeDir(), 'REPORTE.DAT');
}

export function cuentasDatPath(): string {
  return join(mainframeDir(), 'CUENTAS.DAT');
}

/** Bitácora acumulativa en PS (una línea por operación; no sustituye TRANS.DAT). */
export function historialFlatPath(): string {
  return join(mainframeDir(), 'HISTORIAL.DAT');
}

/** Informe de corte diario en mainframe (nombre tipo dataset de cierre). */
export function cierreFlatPath(fechaYmd: string): string {
  const compact = fechaYmd.replaceAll('-', '');
  return join(mainframeDir(), `CIERRE_${compact}.DAT`);
}

export function runJobScriptPath(): string {
  return join(resolveBankCoreRoot(), 'scripts', 'run-job.sh');
}

/** Ruta de la base operacional local (auditoría y trazabilidad). */
export function sqliteDatabasePath(): string {
  const fromEnv = process.env.SQLITE_DB_PATH?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  return join(resolveBankCoreRoot(), 'data', 'bank-core.sqlite');
}
