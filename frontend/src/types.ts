export type TipoTransfer = 'DEBITO' | 'CREDITO'

export interface Cuenta {
  cuenta: string
  nombre: string
  saldo: number
}

export interface TransferResponse {
  status: string
  saldoActualizado: number
  mensaje: string
}

export interface HistorialLine {
  fecha: string
  cuentaSolicitada: string
  tipo: string
  monto: number
  resultadoBatch: string
  saldoReportado: number | null
}

export interface SerieDiaria {
  fecha: string
  transferencias: number
}

export interface AnalyticsResumen {
  registrosAnalizados: number
  porResultado: Record<string, number>
  porTipo: { DEBITO: number; CREDITO: number }
  volumenPorTipo: { DEBITO: number; CREDITO: number }
  serieDiaria: SerieDiaria[]
  indicadores: {
    tasaRechazo: number
    debitosRechazados: number
    montoRechazado: number
    volumenAprobado: number
    cuentaMasFrecuente?: { cuenta: string; operaciones: number }
  }
}

export interface DateRangeFilters {
  desde?: string
  hasta?: string
}

export interface BatchRowResult {
  linea: number
  cuenta: string
  tipo: string
  monto: number
  status: string
  saldoActualizado?: number
  mensaje?: string
  error?: string
}

export interface BatchCsvResponse {
  total: number
  resultados: BatchRowResult[]
}

export interface CierreResponse {
  fecha: string
  archivoRelativo: string
  movimientosDelPeriodo: number
  porResultado: Record<string, number>
  volumenAprobado: number
  operacionesRechazadas: number
  saldoTotalMaestro: number
  generadoEn: string
}
