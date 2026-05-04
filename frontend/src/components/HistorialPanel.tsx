import type { DateRangeFilters, HistorialLine } from '../types'

const fmtMoney = (n: number | null) =>
  n === null || Number.isNaN(n)
    ? '—'
    : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)

function badgeClass(code: string): string {
  if (code === 'OK') return 'bg-emerald-500/15 text-emerald-200 ring-emerald-500/30'
  if (code.includes('BATCH') || code === 'REPORTE_READ_ERROR')
    return 'bg-rose-500/12 text-rose-100 ring-rose-400/25'
  if (code.startsWith('ERROR')) return 'bg-amber-500/12 text-amber-100 ring-amber-400/25'
  return 'bg-slate-500/15 text-slate-200 ring-white/10'
}

export function HistorialPanel({
  lineas,
  loading,
  filters,
  onFiltersChange,
  onRefresh,
}: {
  lineas: HistorialLine[]
  loading: boolean
  filters: DateRangeFilters
  onFiltersChange: (filters: DateRangeFilters) => void
  onRefresh: () => void
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/75 p-6 shadow-xl backdrop-blur-md">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Historial de transferencias</h2>
          <p className="text-sm text-slate-400">
            Bitácora operacional de cada solicitud procesada por el batch: resultado, monto, cuenta y saldo informado.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-slate-400">
            Desde
            <input
              type="date"
              value={filters.desde ?? ''}
              onChange={(ev) => onFiltersChange({ ...filters, desde: ev.target.value || undefined })}
              className="mt-1 block rounded-lg border border-white/10 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-400">
            Hasta
            <input
              type="date"
              value={filters.hasta ?? ''}
              onChange={(ev) => onFiltersChange({ ...filters, hasta: ev.target.value || undefined })}
              className="mt-1 block rounded-lg border border-white/10 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
            />
          </label>
          <button
            type="button"
            onClick={() => onFiltersChange({})}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
          >
            Todo
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Cargando…' : 'Actualizar'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/5">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-black/30 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-3 py-3 font-medium">Fecha (UTC)</th>
              <th className="px-3 py-3 font-medium">Cuenta</th>
              <th className="px-3 py-3 font-medium">Tipo</th>
              <th className="px-3 py-3 font-medium text-right">Monto</th>
              <th className="px-3 py-3 font-medium">Resultado batch</th>
              <th className="px-3 py-3 font-medium text-right">Saldo reportado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {!loading && lineas.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                  Aún no hay movimientos registrados. Ejecuta una transferencia para generar la primera línea.
                </td>
              </tr>
            ) : (
              lineas.map((h, idx) => (
                <tr key={`${h.fecha}-${h.cuentaSolicitada}-${idx}`} className="hover:bg-white/[0.03]">
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-300">{h.fecha}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-emerald-100/90">{h.cuentaSolicitada}</td>
                  <td className="px-3 py-2.5 text-slate-200">{h.tipo}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-100">
                    {fmtMoney(h.monto)}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${badgeClass(h.resultadoBatch)}`}
                    >
                      {h.resultadoBatch}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-100">
                    {fmtMoney(h.saldoReportado)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
