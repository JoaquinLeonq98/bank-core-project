import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { AccountsTable } from './AccountsTable'
import { AnalyticsSection } from './AnalyticsSection'
import { BatchCsvSection } from './BatchCsvSection'
import { DataToolbar } from './DataToolbar'
import { HistorialPanel } from './HistorialPanel'
import { ResultBanner } from './ResultBanner'
import { TransferPanel } from './TransferPanel'
import { authClient } from '../lib/auth-client'
import { fetchCuentas, fetchHistorial, postTransferencia } from '../lib/api'
import type { Cuenta, DateRangeFilters, HistorialLine, TipoTransfer, TransferResponse } from '../types'

interface BankDashboardProps {
  userEmail: string | undefined
}

export function BankDashboard({ userEmail }: BankDashboardProps) {
  const [analyticsTick, setAnalyticsTick] = useState(0)
  const [cuentas, setCuentas] = useState<Cuenta[]>([])
  const [historial, setHistorial] = useState<HistorialLine[]>([])
  const [loadingCuentas, setLoadingCuentas] = useState(true)
  const [loadingHistorial, setLoadingHistorial] = useState(true)
  const [cuenta, setCuenta] = useState('0012345678')
  const [tipo, setTipo] = useState<TipoTransfer>('DEBITO')
  const [monto, setMonto] = useState('100')
  const [dateFilters, setDateFilters] = useState<DateRangeFilters>(() => {
    const today = new Date().toISOString().slice(0, 10)
    return { desde: today, hasta: today }
  })
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<TransferResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadCuentas = useCallback(async () => {
    setLoadingCuentas(true)
    setError(null)
    try {
      const data = await fetchCuentas()
      setCuentas(data)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al cargar cuentas'
      setError(msg)
      setCuentas([])
    } finally {
      setLoadingCuentas(false)
    }
  }, [])

  const loadHistorial = useCallback(async () => {
    setLoadingHistorial(true)
    try {
      const data = await fetchHistorial(80, dateFilters)
      setHistorial(data)
    } catch {
      setHistorial([])
    } finally {
      setLoadingHistorial(false)
    }
  }, [dateFilters])

  useEffect(() => {
    // Sincroniza el tablero con el estado actual de archivos y bitácora.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadCuentas()
    void loadHistorial()
  }, [loadCuentas, loadHistorial])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setResult(null)
    setError(null)

    const parsed = Number(monto.replace(',', '.'))
    if (Number.isNaN(parsed) || parsed <= 0) {
      setError('El monto debe ser un número mayor que cero.')
      setSubmitting(false)
      return
    }

    try {
      const res = await postTransferencia({
        cuenta,
        tipo,
        monto: parsed,
      })
      setResult(res)
      await loadCuentas()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
      await loadCuentas()
    } finally {
      setSubmitting(false)
      void loadHistorial()
      setAnalyticsTick((t) => t + 1)
    }
  }

  async function handleSignOut() {
    await authClient.signOut()
  }

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <header className="mb-10 flex flex-col gap-6 border-b border-white/10 pb-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400/90">
            Plataforma operacional · Core híbrido
          </p>
          <h1 className="mt-2 bg-gradient-to-r from-white via-emerald-100 to-teal-200 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
            Operaciones batch NestJS ↔ COBOL
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Esta interfaz llama al backend NestJS, que escribe <span className="font-mono text-slate-300">TRANS.DAT</span>,
            ejecuta el script tipo JCL y lee <span className="font-mono text-slate-300">REPORTE.DAT</span>. La tabla del
            maestro refleja <span className="font-mono text-slate-300">CUENTAS.DAT</span>; la auditoría operacional queda
            persistida para conciliación, reportes y trazabilidad.
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 sm:items-end">
          <p className="max-w-[240px] truncate text-right text-xs text-slate-500" title={userEmail}>
            {userEmail ?? 'Sesión activa'}
          </p>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <TransferPanel
          cuentas={cuentas}
          cuenta={cuenta}
          tipo={tipo}
          monto={monto}
          submitting={submitting}
          onCuentaChange={setCuenta}
          onTipoChange={setTipo}
          onMontoChange={setMonto}
          onSubmit={handleSubmit}
          onScenario={({ cuenta: c, tipo: t, monto: m }) => {
            setCuenta(c)
            setTipo(t)
            setMonto(m)
            setResult(null)
            setError(null)
          }}
        />

        <div className="space-y-6">
          <ResultBanner
            result={result}
            error={error}
            onDismiss={() => {
              setResult(null)
              setError(null)
            }}
          />

          <aside className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-sm text-slate-400">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Cómo interpretar la respuesta
            </h3>
            <ul className="list-inside list-disc space-y-1.5 leading-relaxed">
              <li>
                <span className="font-mono text-emerald-200/90">OK</span>: COBOL aplicó el movimiento y actualizó el
                maestro.
              </li>
              <li>
                <span className="font-mono text-rose-200/90">ERROR_INSUFICIENTE</span>: débito rechazado; el saldo en
                tabla no cambia.
              </li>
              <li>
                <span className="font-mono text-amber-200/90">ERROR_NO_EXISTE</span>: la cuenta no está en{' '}
                <span className="font-mono">CUENTAS.DAT</span>.
              </li>
              <li>
                Códigos como <span className="font-mono text-slate-300">BATCH_EXEC_ERROR</span> indican fallo al ejecutar
                el job (no se generó un reporte válido).
              </li>
            </ul>
          </aside>
        </div>
      </div>

      <div className="mt-10 space-y-8">
        <DataToolbar />
        <BatchCsvSection
          onProcessed={() => {
            void loadCuentas()
            void loadHistorial()
            setAnalyticsTick((t) => t + 1)
          }}
        />
        <AnalyticsSection filters={dateFilters} refreshKey={analyticsTick} onFiltersChange={setDateFilters} />
      </div>

      <div className="mt-10">
        <AccountsTable cuentas={cuentas} loading={loadingCuentas} onRefresh={() => void loadCuentas()} />
      </div>

      <div className="mt-10">
        <HistorialPanel
          lineas={historial}
          loading={loadingHistorial}
          filters={dateFilters}
          onFiltersChange={setDateFilters}
          onRefresh={() => void loadHistorial()}
        />
      </div>

      <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-slate-600">
        Ejecución local:{' '}
        <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono">backend-nest/</code> +{' '}
        <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono">frontend/</code>. Docker:{' '}
        <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono">docker compose up --build</code> en la raíz del
        repo (watch + dependencias en cada arranque).
      </footer>
    </div>
  )
}
