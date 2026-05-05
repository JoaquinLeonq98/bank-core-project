export class CierreResponseDto {
  /** Fecha del cierre (YYYY-MM-DD, rango UTC). */
  fecha!: string;

  /** Ruta relativa al repo, p. ej. mainframe/CIERRE_20260504.DAT */
  archivoRelativo!: string;

  /** Movimientos contabilizados en bitácora para ese día. */
  movimientosDelPeriodo!: number;

  /** Por código de resultado batch. */
  porResultado!: Record<string, number>;

  /** Suma de montos con resultado OK. */
  volumenAprobado!: number;

  /** Recuentos de rechazo (distinto de OK). */
  operacionesRechazadas!: number;

  /** Suma de saldos del maestro CUENTAS.DAT al momento del cierre. */
  saldoTotalMaestro!: number;

  generadoEn!: string;
}
