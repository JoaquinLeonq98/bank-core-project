import type {
  AnalyticsResumen,
  BatchCsvResponse,
  CierreResponse,
  Cuenta,
  DateRangeFilters,
  HistorialLine,
  TransferResponse,
} from '../types'

/** En desarrollo usa el proxy `/api` de Vite; en producción define `VITE_API_URL`. */
function apiBase(): string {
  const configured = import.meta.env.VITE_API_URL?.trim()
  if (configured) return configured.replace(/\/$/, '')
  if (import.meta.env.DEV) return '/api'
  return ''
}

function nestErrorMessage(data: unknown): string {
  if (!data || typeof data !== 'object') return ''
  const msg = (data as { message?: unknown }).message
  if (Array.isArray(msg)) return msg.join(', ')
  if (typeof msg === 'string') return msg
  return ''
}

const fetchOpts: RequestInit = { credentials: 'include' }

export async function fetchCuentas(): Promise<Cuenta[]> {
  const res = await fetch(`${apiBase()}/cuentas`, fetchOpts)
  const text = await res.text()
  if (!res.ok) {
    let errData: unknown
    try {
      errData = JSON.parse(text)
    } catch {
      errData = text
    }
    const detail =
      typeof errData === 'string' && errData.trim().length > 0
        ? errData
        : nestErrorMessage(errData)
    throw new Error(detail || `No se pudieron cargar las cuentas (${res.status})`)
  }
  try {
    return JSON.parse(text) as Cuenta[]
  } catch {
    throw new Error('Respuesta de /cuentas no es JSON válido')
  }
}

export async function postTransferencia(body: {
  cuenta: string
  tipo: string
  monto: number
}): Promise<TransferResponse> {
  const res = await fetch(`${apiBase()}/transfer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'include',
  })

  let data: unknown
  try {
    data = await res.json()
  } catch {
    throw new Error(`Error de red o servidor (${res.status})`)
  }

  if (!res.ok) {
    const detail = nestErrorMessage(data)
    throw new Error(detail || `La transferencia no pudo procesarse (${res.status})`)
  }

  return data as TransferResponse
}

function appendDateFilters(params: URLSearchParams, filters?: DateRangeFilters) {
  if (filters?.desde) params.set('desde', filters.desde)
  if (filters?.hasta) params.set('hasta', filters.hasta)
}

export async function postHistorialSincronizarArchivo(): Promise<{ lineas: number }> {
  const res = await fetch(`${apiBase()}/historial/sincronizar-archivo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  })
  const text = await res.text()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    data = text
  }
  if (!res.ok) {
    throw new Error(
      nestErrorMessage(data) || `Sincronización de HISTORIAL.DAT fallida (${res.status})`,
    )
  }
  return data as { lineas: number }
}

export async function fetchHistorial(
  limite = 80,
  filters?: DateRangeFilters,
): Promise<HistorialLine[]> {
  const params = new URLSearchParams({ limite: String(limite) })
  appendDateFilters(params, filters)
  const res = await fetch(`${apiBase()}/historial?${params.toString()}`, fetchOpts)
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`No se pudo cargar el historial (${res.status})`)
  }
  try {
    return JSON.parse(text) as HistorialLine[]
  } catch {
    throw new Error('Respuesta de /historial no es JSON válido')
  }
}

export async function downloadReportCsv(path: string, filename: string): Promise<void> {
  const res = await fetch(`${apiBase()}${path}`, fetchOpts)
  if (!res.ok) {
    throw new Error(`Descarga fallida (${res.status}). ¿Sesión caducada?`)
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export async function uploadBatchCsv(file: File): Promise<BatchCsvResponse> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch(`${apiBase()}/batch/csv`, {
    method: 'POST',
    body: fd,
    credentials: 'include',
  })
  let data: unknown
  try {
    data = await res.json()
  } catch {
    throw new Error(`Error del servidor (${res.status})`)
  }
  if (!res.ok) {
    throw new Error(nestErrorMessage(data) || `Carga CSV rechazada (${res.status})`)
  }
  return data as BatchCsvResponse
}

export async function fetchAnalyticsResumen(
  limite = 8000,
  filters?: DateRangeFilters,
): Promise<AnalyticsResumen> {
  const params = new URLSearchParams({ limite: String(limite) })
  appendDateFilters(params, filters)
  const res = await fetch(`${apiBase()}/analytics/resumen?${params.toString()}`, fetchOpts)
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`No se pudo cargar analítica (${res.status})`)
  }
  try {
    return JSON.parse(text) as AnalyticsResumen
  } catch {
    throw new Error('Respuesta de analítica no es JSON válido')
  }
}

export async function postCierreGenerar(fecha?: string): Promise<CierreResponse> {
  const res = await fetch(`${apiBase()}/cierre`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fecha ? { fecha } : {}),
    credentials: 'include',
  })
  const text = await res.text()
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    data = text
  }
  if (!res.ok) {
    throw new Error(nestErrorMessage(data) || `Cierre rechazado (${res.status})`)
  }
  return data as CierreResponse
}

export async function downloadCierreArchivo(fecha: string, filename: string): Promise<void> {
  const params = new URLSearchParams({ fecha })
  const res = await fetch(`${apiBase()}/cierre/archivo?${params.toString()}`, fetchOpts)
  if (!res.ok) {
    throw new Error(`Descarga de cierre fallida (${res.status}). Genere primero el cierre.`)
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
