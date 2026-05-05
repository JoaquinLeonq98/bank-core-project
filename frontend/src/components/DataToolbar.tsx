import { useState } from 'react'
import {
  downloadCierreArchivo,
  downloadReportCsv,
  postCierreGenerar,
  postHistorialSincronizarArchivo,
} from '../lib/api'
import type { CierreResponse } from '../types'

export function DataToolbar() {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [fechaCierre, setFechaCierre] = useState(() => new Date().toISOString().slice(0, 10))
  const [ultimoCierre, setUltimoCierre] = useState<CierreResponse | null>(null)
  const [historialLineas, setHistorialLineas] = useState<number | null>(null)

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

  async function sincronizarHistorial() {
    setError(null)
    setBusy('hist-sync')
    try {
      const { lineas } = await postHistorialSincronizarArchivo()
      setHistorialLineas(lineas)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo sincronizar HISTORIAL.DAT')
    } finally {
      setBusy(null)
    }
  }

  async function generarCierre() {
    setError(null)
    setBusy('cierre')
    try {
      const res = await postCierreGenerar(fechaCierre || undefined)
      setUltimoCierre(res)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error en cierre')
    } finally {
      setBusy(null)
    }
  }

  async function descargarCierre() {
    const f = fechaCierre?.trim()
    if (!f) return
    setError(null)
    setBusy('cierre-dl')
    try {
      const compact = f.replaceAll('-', '')
      await downloadCierreArchivo(f, `CIERRE_${compact}.DAT`)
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

      <div className="mt-10 border-t border-white/10 pt-8">
        <h2 className="text-lg font-semibold text-white">Corte / cierre diario (mainframe)</h2>
        <p className="mt-1 text-sm text-slate-400">
          Genera <span className="font-mono text-slate-300">CIERRE_YYYYMMDD.DAT</span> con resumen del día (UTC), snapshot
          de <span className="font-mono text-slate-300">CUENTAS.DAT</span> y el detalle de movimientos en bitácora. El API
          reconstruye <span className="font-mono text-slate-300">HISTORIAL.DAT</span> desde la bitácora al arrancar; si
          el archivo en disco no cuadra con la web, vuelve a generarlo aquí.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!!busy}
            onClick={() => void sincronizarHistorial()}
            className="rounded-lg border border-cyan-500/35 bg-cyan-950/25 px-4 py-2 text-sm font-medium text-cyan-100 transition hover:bg-cyan-900/35 disabled:opacity-50"
          >
            {busy === 'hist-sync' ? 'Sincronizando…' : 'Regenerar HISTORIAL.DAT'}
          </button>
          {historialLineas !== null && (
            <span className="text-xs text-slate-500">
              Última sincronización: <span className="tabular-nums text-slate-400">{historialLineas}</span> líneas
              escritas.
            </span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-xs text-slate-400">
            Día (UTC)
            <input
              type="date"
              value={fechaCierre}
              onChange={(ev) => setFechaCierre(ev.target.value)}
              className="mt-1 block rounded-lg border border-white/10 bg-slate-950 px-3 py-1.5 text-sm text-slate-100"
            />
          </label>
          <button
            type="button"
            disabled={!!busy}
            onClick={() => void generarCierre()}
            className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-4 py-2 text-sm font-medium text-amber-100 transition hover:bg-amber-900/40 disabled:opacity-50"
          >
            {busy === 'cierre' ? 'Generando…' : 'Generar cierre'}
          </button>
          <button
            type="button"
            disabled={!!busy || !fechaCierre}
            onClick={() => void descargarCierre()}
            className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50"
          >
            {busy === 'cierre-dl' ? 'Descargando…' : 'Descargar .DAT'}
          </button>
        </div>
        {ultimoCierre && (
          <p className="mt-3 text-xs text-slate-500">
            Último: archivo <span className="font-mono text-slate-400">{ultimoCierre.archivoRelativo}</span> —{' '}
            {ultimoCierre.movimientosDelPeriodo} movimientos, volumen aprobado{' '}
            {ultimoCierre.volumenAprobado.toFixed(2)}, rechazos {ultimoCierre.operacionesRechazadas}.
          </p>
        )}
      </div>

      {error && (
        <p className="mt-3 text-sm text-rose-300" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
