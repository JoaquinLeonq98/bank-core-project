import { BadRequestException, Injectable } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import { TransferService } from '../transfer/transfer.service';
import { TipoTransfer } from '../transfer/enums/tipo-transfer.enum';
import type { CreateTransferDto } from '../transfer/dto/create-transfer.dto';

export interface BatchRowResult {
  linea: number;
  cuenta: string;
  tipo: string;
  monto: number;
  status: string;
  saldoActualizado?: number;
  mensaje?: string;
  error?: string;
}

/**
 * Importación CSV → procesamiento secuencial por fila (misma tubería que POST /transfer).
 * Los bancos suelen usar cargas masivas vía batch/mainframe o ETL; esta capa ilustra el patrón
 * con el mismo COBOL llamado una vez por movimiento.
 */
@Injectable()
export class BatchService {
  private readonly maxRows = 300;

  constructor(private readonly transferService: TransferService) {}

  async procesarCsv(
    buffer: Buffer,
  ): Promise<{ total: number; resultados: BatchRowResult[] }> {
    let records: Record<string, string>[];
    try {
      records = parse(buffer.toString('utf8'), {
        columns: (header: string[]) =>
          header.map((h) =>
            h
              .trim()
              .toLowerCase()
              .normalize('NFD')
              .replace(/\u0300-\u036f/g, ''),
          ),
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
      });
    } catch {
      throw new BadRequestException('CSV ilegible o mal formado.');
    }

    if (records.length === 0) {
      throw new BadRequestException('El CSV no contiene filas de datos.');
    }
    if (records.length > this.maxRows) {
      throw new BadRequestException(`Máximo ${this.maxRows} filas por carga.`);
    }

    const resultados: BatchRowResult[] = [];
    let linea = 2;

    for (const rec of records) {
      const cuenta = rec['cuenta']?.trim() ?? '';
      const tipoRaw = (rec['tipo'] ?? '').trim().toUpperCase();
      const montoStr = (rec['monto'] ?? '').trim().replace(',', '.');
      const monto = Number(montoStr);

      if (
        !cuenta ||
        (tipoRaw !== 'DEBITO' && tipoRaw !== 'CREDITO') ||
        Number.isNaN(monto) ||
        monto <= 0
      ) {
        resultados.push({
          linea,
          cuenta,
          tipo: tipoRaw,
          monto,
          status: 'VALIDATION_ERROR',
          error: 'cuenta, tipo (DEBITO|CREDITO) o monto inválido',
        });
        linea++;
        continue;
      }

      const dto: CreateTransferDto = {
        cuenta,
        tipo: tipoRaw as TipoTransfer,
        monto,
      };

      try {
        const resp = await this.transferService.ejecutarTransferencia(dto);
        resultados.push({
          linea,
          cuenta,
          tipo: tipoRaw,
          monto,
          status: resp.status,
          saldoActualizado: resp.saldoActualizado,
          mensaje: resp.mensaje,
        });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        resultados.push({
          linea,
          cuenta,
          tipo: tipoRaw,
          monto,
          status: 'API_ERROR',
          error: msg,
        });
      }
      linea++;
    }

    return { total: resultados.length, resultados };
  }
}
