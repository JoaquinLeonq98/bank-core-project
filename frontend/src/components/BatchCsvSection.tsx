import { useRef, useState } from 'react'
import { uploadBatchCsv } from '../lib/api'
import type { BatchCsvResponse } from '../types'

interface BatchCsvSectionProps {
  onProcessed?: () => void
}

export function BatchCsvSection({ onProcessed }: BatchCsvSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState<BatchCsvResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file?.size) return
    setError(null)
    setResult(null)
    setBusy(true)
    try {
      const data = await uploadBatchCsv(file)
      setResult(data)
      onProcessed?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo procesar el CSV')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function generateOperationalSample() {
    const rows = [
      ['cuenta', 'tipo', 'monto'],
      ['0012345678', 'DEBITO', '125.25'],
      ['0033445566', 'CREDITO', '75.00'],
      ['0098765432', 'DEBITO', '500.00'],
      ['0055512345', 'DEBITO', '2100.40'],
      ['9999999999', 'CREDITO', '50.00'],
      ['0077112233', 'DEBITO', '80.00'],
      ['0044889900', 'DEBITO', '200.00'],
      ['0012345678', 'CREDITO', '300.00'],
      ['0066778899', 'DEBITO', '25.90'],
      ['0022334455', 'DEBITO', '450.00'],
      ['0099887766', 'CREDITO', '1200.00'],
      ['0033445566', 'DEBITO', '30.00'],
    ]
    const csv = rows.map((row) => row.join(',')).join('\n')
    const file = new File([csv], `operaciones-${Date.now()}.csv`, { type: 'text/csv' })
    await handleFile(file)
  }

  const okCount =
    result?.resultados.filter((r) => r.status === 'OK').length ?? 0
  const failCount = result ? result.total - okCount : 0

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
      <h2 className="text-lg font-semibold text-white">Carga masiva de operaciones</h2>
      <p className="mt-1 text-sm text-slate-400">
        Cabecera obligatoria: <span className="font-mono text-slate-300">cuenta,tipo,monto</span>.
        Tipos <span className="font-mono">DEBITO</span> o <span className="font-mono">CREDITO</span>. Hasta 300
        filas por archivo; cada fila ejecuta el mismo pipeline transaccional que una operación unitaria y actualiza el
        maestro operativo.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="block text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-700 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-emerald-600"
          onChange={(ev) => void handleFile(ev.target.files?.[0])}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => void generateOperationalSample()}
          className="rounded-lg border border-cyan-500/30 bg-cyan-950/30 px-4 py-2 text-sm font-medium text-cyan-100 hover:bg-cyan-900/40 disabled:opacity-50"
        >
          Generar muestra operativa
        </button>
        {busy && <span className="text-sm text-amber-200">Procesando filas…</span>}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        La muestra mezcla aprobaciones y rechazos para alimentar métricas de conciliación, saldos y auditoría.
      </p>

      {error && (
        <p className="mt-3 text-sm text-rose-300" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap gap-4 text-sm">
            <span className="rounded-lg bg-slate-900/80 px-3 py-1 text-slate-300">
              Filas: <strong className="text-white">{result.total}</strong>
            </span>
            <span className="rounded-lg bg-emerald-950/60 px-3 py-1 text-emerald-200">
              OK: <strong>{okCount}</strong>
            </span>
            <span className="rounded-lg bg-rose-950/50 px-3 py-1 text-rose-200">
              Resto / errores: <strong>{failCount}</strong>
            </span>
          </div>

          <div className="max-h-72 overflow-auto rounded-xl border border-white/10">
            <table className="min-w-full text-left text-xs text-slate-300">
              <thead className="sticky top-0 bg-slate-900/95 text-[10px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Línea</th>
                  <th className="px-3 py-2">Cuenta</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2">Monto</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {result.resultados.map((r) => (
                  <tr key={r.linea} className="border-t border-white/5">
                    <td className="px-3 py-2 font-mono">{r.linea}</td>
                    <td className="px-3 py-2 font-mono">{r.cuenta}</td>
                    <td className="px-3 py-2">{r.tipo}</td>
                    <td className="px-3 py-2 font-mono">{r.monto}</td>
                    <td className="px-3 py-2">
                      <span
                        className={
                          r.status === 'OK'
                            ? 'text-emerald-400'
                            : r.status === 'VALIDATION_ERROR'
                              ? 'text-amber-400'
                              : 'text-rose-300'
                        }
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-3 py-2 text-slate-500" title={r.mensaje ?? r.error}>
                      {r.mensaje ?? r.error ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
