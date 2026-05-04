import type { TransferResponse } from '../types'

const fmtMoney = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)

export function ResultBanner({
  result,
  error,
  onDismiss,
}: {
  result: TransferResponse | null
  error: string | null
  onDismiss: () => void
}) {
  if (!result && !error) return null

  const ok = result?.status === 'OK'
  const warn =
    result &&
    result.status !== 'OK' &&
    !result.status.startsWith('ERROR_TRANS') &&
    result.status !== 'ERROR_ARCHIVO_VACIO'

  return (
    <div
      role="status"
      className={`rounded-2xl border p-5 shadow-lg backdrop-blur-sm transition-colors ${
        error
          ? 'border-rose-400/40 bg-rose-950/40'
          : ok
            ? 'border-emerald-400/35 bg-emerald-950/35'
            : warn
              ? 'border-amber-400/35 bg-amber-950/30'
              : 'border-slate-600/50 bg-slate-900/50'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2 text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Resultado del batch (REPORTE.DAT)
          </p>
          {error ? (
            <p className="text-base font-medium text-rose-100">{error}</p>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="rounded-full bg-black/25 px-3 py-1 font-mono text-sm text-emerald-100">
                  {result?.status}
                </span>
                <span className="text-sm text-slate-400">
                  Saldo reportado:{' '}
                  <strong className="text-slate-100">{fmtMoney(result?.saldoActualizado ?? 0)}</strong>
                </span>
              </div>
              <p className="max-w-prose text-sm leading-relaxed text-slate-300">{result?.mensaje}</p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
        >
          Cerrar
        </button>
      </div>
    </div>
  )
}
