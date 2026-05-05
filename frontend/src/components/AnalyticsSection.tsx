import { useCallback, useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fetchAnalyticsResumen } from '../lib/api'
import type { AnalyticsResumen, DateRangeFilters } from '../types'

const PIE_COLORS = ['#34d399', '#f87171', '#fbbf24', '#94a3b8', '#a78bfa', '#38bdf8', '#fb7185']

const fmtMoney = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n)

const RESULT_LABELS: Record<string, string> = {
  OK: 'Aprobadas',
  ERROR_INSUFICIENTE: 'Rechazo por fondos',
  ERROR_NO_EXISTE: 'Cuenta inexistente',
  ERROR_TRANS_INVALIDA: 'Solicitud inválida',
  BATCH_EXEC_ERROR: 'Falla técnica',
  REPORTE_READ_ERROR: 'Reporte no disponible',
}

interface AnalyticsSectionProps {
  filters: DateRangeFilters
  refreshKey: number
  onFiltersChange: (filters: DateRangeFilters) => void
}

export function AnalyticsSection({ filters, refreshKey, onFiltersChange }: AnalyticsSectionProps) {
  const [data, setData] = useState<AnalyticsResumen | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchAnalyticsResumen(8000, filters)
      setData(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se cargó la analítica')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    // Carga inicial y recarga al cambiar filtros externos.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
  }, [load, refreshKey])

  const porResultadoPie =
    data &&
    Object.entries(data.porResultado).map(([name, value]) => ({
      name: RESULT_LABELS[name] ?? name,
      value,
    }))

  const volumenBars =
    data &&
    [
      { nombre: 'Débitos solicitados', monto: data.volumenPorTipo.DEBITO },
      { nombre: 'Créditos solicitados', monto: data.volumenPorTipo.CREDITO },
    ]

  const rejectionPercent = data ? data.indicadores.tasaRechazo * 100 : 0
  const operationalStatus =
    rejectionPercent >= 25
      ? { label: 'Atención requerida', className: 'text-rose-200' }
      : rejectionPercent >= 10
        ? { label: 'Monitorear', className: 'text-amber-200' }
        : { label: 'Normal', className: 'text-emerald-200' }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Panel de control operativo</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Convierte el registro transaccional en señales de negocio: rechazos, volumen procesado, concentración por
            cuenta y actividad diaria para conciliación y seguimiento de riesgo operativo.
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
            className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-slate-300 hover:bg-white/5"
          >
            Todo
          </button>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="rounded-lg border border-emerald-500/30 px-3 py-1.5 text-sm text-emerald-100 hover:bg-emerald-500/10 disabled:opacity-50"
          >
            {loading ? 'Actualizando…' : 'Actualizar'}
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-4 text-sm text-rose-300" role="alert">
          {error}
        </p>
      )}

      {!loading && data && data.registrosAnalizados === 0 && (
        <p className="mt-6 text-sm text-slate-500">Aún no hay transferencias en el historial para graficar.</p>
      )}

      {data && data.registrosAnalizados > 0 && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[10px] uppercase tracking-wide text-slate-500">Movimientos analizados</p>
              <p className="mt-1 text-2xl font-semibold text-white">{data.registrosAnalizados}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[10px] uppercase tracking-wide text-slate-500">Tasa de rechazo</p>
              <p className="mt-1 text-2xl font-semibold text-amber-200">
                {(data.indicadores.tasaRechazo * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[10px] uppercase tracking-wide text-slate-500">Monto rechazado</p>
              <p className="mt-1 text-2xl font-semibold text-rose-200">{fmtMoney(data.indicadores.montoRechazado)}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[10px] uppercase tracking-wide text-slate-500">Estado operativo</p>
              <p className={`mt-1 text-lg font-semibold ${operationalStatus.className}`}>{operationalStatus.label}</p>
              <p className="text-xs text-slate-500">{data.indicadores.debitosRechazados} débitos rechazados</p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-emerald-500/15 bg-emerald-950/15 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200">Qué decisión soporta</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Si sube el rechazo por fondos o cuentas inexistentes, operaciones puede revisar límites, onboarding,
                calidad del maestro y posibles intentos repetidos antes de liberar más cargas batch.
              </p>
              <p className="mt-3 text-xs text-slate-400">
                Volumen aprobado en el periodo:{' '}
                <span className="font-semibold text-emerald-100">{fmtMoney(data.indicadores.volumenAprobado)}</span>.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[10px] uppercase tracking-wide text-slate-500">Cuenta con más actividad</p>
              <p className="mt-1 truncate font-mono text-lg text-emerald-200">
                {data.indicadores.cuentaMasFrecuente?.cuenta ?? '—'}
              </p>
              <p className="text-xs text-slate-500">
                {data.indicadores.cuentaMasFrecuente
                  ? `${data.indicadores.cuentaMasFrecuente.operaciones} ops`
                  : ''}
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            <div className="min-h-[300px]">
              <h3 className="mb-1 text-sm font-medium text-slate-300">Resultado de procesamiento</h3>
              <p className="mb-2 text-xs text-slate-500">Permite ver si el rechazo viene de fondos, cuentas inexistentes o errores técnicos.</p>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart margin={{ top: 16, right: 12, bottom: 8, left: 12 }}>
                  <Pie
                    data={porResultadoPie ?? []}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={0}
                    outerRadius={78}
                    paddingAngle={1}
                    label={false}
                  >
                    {(porResultadoPie ?? []).map((_, i) => (
                      <Cell key={String(i)} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="#0f172a" strokeWidth={1} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }}
                    labelStyle={{ color: '#e2e8f0' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              {porResultadoPie && porResultadoPie.length > 0 && (
                <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 px-1 text-left sm:justify-start">
                  {porResultadoPie.map((entry, i) => (
                    <li key={entry.name} className="flex min-w-0 max-w-full items-center gap-2 text-xs text-slate-300">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                        aria-hidden
                      />
                      <span className="break-words leading-snug">
                        <span className="text-slate-200">{entry.name}</span>
                        <span className="ml-1.5 tabular-nums text-slate-500">({entry.value})</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="min-h-[280px]">
              <h3 className="mb-1 text-sm font-medium text-slate-300">Exposición monetaria solicitada</h3>
              <p className="mb-2 text-xs text-slate-500">Ayuda a dimensionar carga operativa y concentración entre débitos y créditos.</p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={volumenBars ?? []} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="nombre" stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }}
                    formatter={(value) =>
                      [
                        typeof value === 'number'
                          ? fmtMoney(value)
                          : String(value ?? ''),
                        'Monto',
                      ] as [string, string]
                    }
                  />
                  <Bar dataKey="monto" fill="#34d399" radius={[6, 6, 0, 0]} name="Monto" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="min-h-[280px] lg:col-span-2">
              <h3 className="mb-1 text-sm font-medium text-slate-300">Actividad diaria</h3>
              <p className="mb-2 text-xs text-slate-500">Sirve para detectar picos de operación y validar ventanas de procesamiento batch.</p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.serieDiaria} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="fecha" stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} />
                  <Bar dataKey="transferencias" fill="#2dd4bf" radius={[4, 4, 0, 0]} name="Transferencias" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
