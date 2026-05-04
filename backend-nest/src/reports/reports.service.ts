import { Injectable } from '@nestjs/common';
import { CuentasService } from '../cuentas/cuentas.service';
import { HistorialService } from '../historial/historial.service';

/** Escapa celda CSV (RFC 4180). */
function csvCell(value: string | number): string {
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function csvRow(cells: (string | number)[]): string {
  return cells.map(csvCell).join(',');
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly cuentas: CuentasService,
    private readonly historial: HistorialService,
  ) {}

  async cuentasCsv(): Promise<string> {
    const cuentas = await this.cuentas.listar();
    const lines = [csvRow(['cuenta', 'nombre', 'saldo'])];
    for (const c of cuentas) {
      lines.push(csvRow([c.cuenta, c.nombre, c.saldo.toFixed(2)]));
    }
    return lines.join('\n');
  }

  async historialCsv(limite = 10_000): Promise<string> {
    const rows = await this.historial.listar(Math.min(limite, 50_000));
    const lines = [
      csvRow([
        'fecha_utc',
        'cuenta',
        'tipo',
        'monto',
        'resultado_batch',
        'saldo_reportado',
      ]),
    ];
    for (const r of rows) {
      lines.push(
        csvRow([
          r.fecha,
          r.cuentaSolicitada,
          r.tipo,
          r.monto.toFixed(2),
          r.resultadoBatch,
          r.saldoReportado === null ? '' : r.saldoReportado.toFixed(2),
        ]),
      );
    }
    return lines.join('\n');
  }

  /** Exportación combinada para análisis (dos bloques separados por línea en blanco). */
  async combinadoCsv(): Promise<string> {
    const [cuentasBlock, histBlock] = await Promise.all([
      this.cuentasCsv(),
      this.historialCsv(),
    ]);
    return [
      '=== CUENTAS ===',
      cuentasBlock,
      '',
      '=== HISTORIAL TRANSFERENCIAS ===',
      histBlock,
    ].join('\n');
  }
}
