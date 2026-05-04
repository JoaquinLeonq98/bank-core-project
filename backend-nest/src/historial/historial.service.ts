import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  LessThanOrEqual,
  MoreThanOrEqual,
  type FindOptionsWhere,
  Repository,
} from 'typeorm';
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
export class HistorialService {
  private readonly logger = new Logger(HistorialService.name);

  constructor(
    @InjectRepository(TransferenciaEntity)
    private readonly repo: Repository<TransferenciaEntity>,
  ) {}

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
    await this.repo.save(row);
    this.logger.log(
      `Historial DB: ${linea.resultadoBatch} cuenta=${linea.cuentaSolicitada}`,
    );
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
