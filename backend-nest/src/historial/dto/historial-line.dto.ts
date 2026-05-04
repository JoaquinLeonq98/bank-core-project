/** Vista fila de la bitácora operacional de transferencias. */
export class HistorialLineDto {
  fecha!: string;

  cuentaSolicitada!: string;

  tipo!: string;

  monto!: number;

  /** Estado devuelto por COBOL o código interno si falló la tubería batch. */
  resultadoBatch!: string;

  /** Saldo informado en REPORTE.DAT; null si no aplicó. */
  saldoReportado!: number | null;
}
