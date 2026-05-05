import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { promises as fs } from 'fs';
import {
  Between,
  LessThanOrEqual,
  MoreThanOrEqual,
  type FindOptionsWhere,
  Repository,
} from 'typeorm';
import { historialFlatPath } from '../config/bank-core-paths';
import { TransferenciaEntity } from '../database/entities/transferencia.entity';
import { HistorialLineDto } from './dto/historial-line.dto';

export interface RegistroHistorialInput {
  cuentaSolicitada: string;
  tipo: string;
  monto: number;
  resultadoBatch: string;
  saldoReportado: number | null;
}

export interface HistorialFiltro {
  desde?: Date;
  hasta?: Date;
}

function buildDateWhere(
  filtro: HistorialFiltro,
): FindOptionsWhere<TransferenciaEntity> {
  if (filtro.desde && filtro.hasta) {
    return { createdAt: Between(filtro.desde, filtro.hasta) };
  }
  if (filtro.desde) {
    return { createdAt: MoreThanOrEqual(filtro.desde) };
  }
  if (filtro.hasta) {
    return { createdAt: LessThanOrEqual(filtro.hasta) };
  }
  return {};
}

/**
 * Persistencia de la bitácora operacional (capa moderna).
 * El ledger batch sigue viviendo en CUENTAS.DAT gobernado por COBOL.
 */
@Injectable()
export class HistorialService implements OnModuleInit {
  private readonly logger = new Logger(HistorialService.name);

  constructor(
    @InjectRepository(TransferenciaEntity)
    private readonly repo: Repository<TransferenciaEntity>,
  ) {}

  /**
   * Al arranque reescribe HISTORIAL.DAT desde la bitácora SQLite para no quedar corto
   * contra registros anteriores (migraciones, arranques sin append, otra ruta de datos).
   */
  async onModuleInit(): Promise<void> {
    try {
      const n = await this.rebuildHistorialFlatFileFromDb();
      this.logger.log(`HISTORIAL.DAT alineado con la bitácora (${n} movimientos).`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      this.logger.warn(`No se pudo sincronizar HISTORIAL.DAT al iniciar: ${msg}`);
    }
  }

  async registrar(linea: RegistroHistorialInput): Promise<void> {
    const row = this.repo.create({
      cuentaSolicitada: linea.cuentaSolicitada,
      tipo: linea.tipo,
      monto: linea.monto,
      resultadoBatch: linea.resultadoBatch,
      saldoReportado:
        linea.saldoReportado === null || Number.isNaN(linea.saldoReportado)
          ? null
          : linea.saldoReportado,
    });
    const saved = await this.repo.save(row);
    await this.appendMainframeHistorial(saved);
    this.logger.log(
      `Historial DB: ${linea.resultadoBatch} cuenta=${linea.cuentaSolicitada}`,
    );
  }

  /**
   * Reescribe `HISTORIAL.DAT` con todas las filas de la tabla `transferencias`
   * (orden cronológico). Útil tras depósitos viejos sin archivo PS o para forzar conciliación.
   */
  async rebuildHistorialFlatFileFromDb(): Promise<number> {
    const rows = await this.repo.find({
      order: { createdAt: 'ASC' },
    });
    const path = historialFlatPath();
    if (rows.length === 0) {
      await fs.writeFile(path, '', 'utf8');
      return 0;
    }
    const lines = rows.map((r) => {
      const saldoStr =
        r.saldoReportado === null || Number.isNaN(r.saldoReportado)
          ? ''
          : r.saldoReportado.toFixed(2);
      return `${r.createdAt.toISOString()}|${r.cuentaSolicitada}|${r.tipo}|${r.monto.toFixed(2)}|${r.resultadoBatch}|${saldoStr}`;
    });
    await fs.writeFile(path, `${lines.join('\n')}\n`, 'utf8');
    return rows.length;
  }

  /**
   * Réplica en PS: append de la fila recién persistida (misma marca de tiempo que la DB).
   */
  private async appendMainframeHistorial(
    entity: TransferenciaEntity,
  ): Promise<void> {
    const saldoStr =
      entity.saldoReportado === null || Number.isNaN(entity.saldoReportado)
        ? ''
        : entity.saldoReportado.toFixed(2);
    const record = `${entity.createdAt.toISOString()}|${entity.cuentaSolicitada}|${entity.tipo}|${entity.monto.toFixed(2)}|${entity.resultadoBatch}|${saldoStr}\n`;
    try {
      await fs.appendFile(historialFlatPath(), record, 'utf8');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      this.logger.error(`No se pudo append a HISTORIAL.DAT: ${msg}`);
      throw e;
    }
  }

  async listar(
    limite = 100,
    filtro: HistorialFiltro = {},
  ): Promise<HistorialLineDto[]> {
    const take = Math.min(Math.max(limite, 1), 1000);
    const rows = await this.repo.find({
      where: buildDateWhere(filtro),
      order: { createdAt: 'DESC' },
      take,
    });

    return rows.map((r) => ({
      fecha: r.createdAt.toISOString(),
      cuentaSolicitada: r.cuentaSolicitada,
      tipo: r.tipo,
      monto: r.monto,
      resultadoBatch: r.resultadoBatch,
      saldoReportado: r.saldoReportado,
    }));
  }
}
