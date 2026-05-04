import { useState } from 'react'
import { downloadReportCsv } from '../lib/api'

export function DataToolbar() {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  async function run(label: string, path: string, filename: string) {
    setError(null)
    setBusy(label)
    try {
      await downloadReportCsv(path, filename)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error en descarga')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
      <h2 className="text-lg font-semibold text-white">Exportar datos (CSV)</h2>
      <p className="mt-1 text-sm text-slate-400">
        UTF-8 con BOM para Excel. Incluye maestro de cuentas, bitácora operacional o vista combinada para análisis
        externo y conciliación.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!!busy}
          onClick={() =>
            void run('cuentas', '/reports/export/cuentas.csv', 'cuentas_export.csv')
          }
          className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-2 text-sm font-medium text-emerald-100 transition hover:bg-emerald-900/50 disabled:opacity-50"
        >
          {busy === 'cuentas' ? 'Descargando…' : 'CUENTAS.DAT → CSV'}
        </button>
        <button
          type="button"
          disabled={!!busy}
          onClick={() =>
            void run('historial', '/reports/export/historial.csv', 'historial_export.csv')
          }
          className="rounded-lg border border-teal-500/40 bg-teal-950/30 px-4 py-2 text-sm font-medium text-teal-100 transition hover:bg-teal-900/40 disabled:opacity-50"
        >
          {busy === 'historial' ? 'Descargando…' : 'Bitácora operacional'}
        </button>
        <button
          type="button"
          disabled={!!busy}
          onClick={() =>
            void run('combinado', '/reports/export/combinado.csv', 'combinado_export.csv')
          }
          className="rounded-lg border border-slate-500/40 bg-slate-900/50 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800/60 disabled:opacity-50"
        >
          {busy === 'combinado' ? 'Descargando…' : 'Combinado'}
        </button>
      </div>
      {error && (
        <p className="mt-3 text-sm text-rose-300" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
