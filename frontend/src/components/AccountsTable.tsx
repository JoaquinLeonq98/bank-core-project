import type { Cuenta } from '../types'

const fmtMoney = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)

export function AccountsTable({
  cuentas,
  loading,
  onRefresh,
}: {
  cuentas: Cuenta[]
  loading: boolean
  onRefresh: () => void
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/75 p-6 shadow-xl backdrop-blur-md">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Maestro legacy</h2>
          <p className="text-sm text-slate-400">Contenido actual de CUENTAS.DAT (ordenado por cuenta).</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-sm font-medium text-emerald-100 hover:bg-emerald-400/15 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Actualizando…' : 'Refrescar'}
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/5">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-black/30 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Cuenta</th>
              <th className="px-4 py-3 font-medium">Titular</th>
              <th className="px-4 py-3 font-medium text-right">Saldo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {cuentas.length === 0 && !loading ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                  No hay cuentas cargadas. ¿Está el backend en ejecución?
                </td>
              </tr>
            ) : (
              cuentas.map((c) => (
                <tr key={c.cuenta} className="hover:bg-white/[0.03]">
                  <td className="px-4 py-3 font-mono text-emerald-100/90">{c.cuenta}</td>
                  <td className="px-4 py-3 text-slate-200">{c.nombre}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-100">
                    {fmtMoney(c.saldo)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Tras un débito o crédito exitoso, los saldos aquí reflejan lo escrito por COBOL en el batch.
      </p>
    </section>
  )
}
