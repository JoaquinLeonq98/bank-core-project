import type { FormEvent } from 'react'
import type { Cuenta, TipoTransfer } from '../types'

export function TransferPanel({
  cuentas,
  cuenta,
  tipo,
  monto,
  submitting,
  onCuentaChange,
  onTipoChange,
  onMontoChange,
  onSubmit,
  onScenario,
}: {
  cuentas: Cuenta[]
  cuenta: string
  tipo: TipoTransfer
  monto: string
  submitting: boolean
  onCuentaChange: (v: string) => void
  onTipoChange: (v: TipoTransfer) => void
  onMontoChange: (v: string) => void
  onSubmit: (e: FormEvent) => void
  onScenario: (patch: { cuenta: string; tipo: TipoTransfer; monto: string }) => void
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/75 p-6 shadow-xl backdrop-blur-md">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white">Nueva transferencia</h2>
        <p className="text-sm text-slate-400">
          Genera TRANS.DAT y lanza el job simulado (<code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-emerald-200/90">run-job.sh</code>
          ).
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <ScenarioChip
          label="Débito válido"
          hint="Cuenta con saldo alto"
          onClick={() =>
            onScenario({ cuenta: '0012345678', tipo: 'DEBITO', monto: '120.50' })
          }
        />
        <ScenarioChip
          label="Saldo insuficiente"
          hint="0098765432"
          onClick={() =>
            onScenario({ cuenta: '0098765432', tipo: 'DEBITO', monto: '500' })
          }
        />
        <ScenarioChip
          label="Cuenta inexistente"
          hint="No está en CUENTAS.DAT"
          onClick={() =>
            onScenario({ cuenta: '9999999999', tipo: 'CREDITO', monto: '10' })
          }
        />
        <ScenarioChip
          label="Crédito VIP"
          hint="Suma saldo"
          onClick={() =>
            onScenario({ cuenta: '0011998877', tipo: 'CREDITO', monto: '2500' })
          }
        />
      </div>

      <form className="space-y-4" onSubmit={onSubmit}>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Cuenta</span>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) onCuentaChange(e.target.value)
              }}
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-slate-100 outline-none ring-emerald-400/0 transition focus:ring-2 focus:ring-emerald-400/40 sm:max-w-xs"
            >
              <option value="">Elegir del maestro…</option>
              {cuentas.map((c) => (
                <option key={c.cuenta} value={c.cuenta}>
                  {c.cuenta} — {c.nombre}
                </option>
              ))}
            </select>
            <input
              required
              value={cuenta}
              onChange={(e) => onCuentaChange(e.target.value.trim())}
              placeholder="O escribe el número manualmente"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 font-mono text-sm text-emerald-50 outline-none ring-emerald-400/0 transition focus:ring-2 focus:ring-emerald-400/40"
            />
          </div>
        </label>

        <fieldset className="space-y-2">
          <legend className="text-xs font-medium uppercase tracking-wide text-slate-400">Tipo</legend>
          <div className="flex gap-3">
            {(['DEBITO', 'CREDITO'] as const).map((t) => (
              <label
                key={t}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  tipo === t
                    ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-50'
                    : 'border-white/10 bg-black/20 text-slate-300 hover:border-white/20'
                }`}
              >
                <input
                  type="radio"
                  name="tipo"
                  value={t}
                  checked={tipo === t}
                  onChange={() => onTipoChange(t)}
                  className="accent-emerald-400"
                />
                {t === 'DEBITO' ? 'Débito' : 'Crédito'}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Monto</span>
          <input
            required
            inputMode="decimal"
            min="0"
            step="any"
            value={monto}
            onChange={(e) => onMontoChange(e.target.value)}
            placeholder="Ej. 100.50"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 font-mono text-sm text-slate-50 outline-none ring-emerald-400/0 transition focus:ring-2 focus:ring-emerald-400/40 sm:max-w-xs"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {submitting ? 'Ejecutando batch…' : 'Enviar al mainframe simulado'}
        </button>
      </form>
    </section>
  )
}

function ScenarioChip({
  label,
  hint,
  onClick,
}: {
  label: string
  hint: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-left text-xs font-medium text-slate-200 hover:border-emerald-400/30 hover:bg-emerald-400/10"
    >
      <span className="block">{label}</span>
      <span className="block font-normal text-slate-500 group-hover:text-slate-400">{hint}</span>
    </button>
  )
}
