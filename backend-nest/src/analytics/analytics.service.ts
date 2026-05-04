import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  LessThanOrEqual,
  MoreThanOrEqual,
  type FindOptionsWhere,
  Repository,
} from 'typeorm';
import { TransferenciaEntity } from '../database/entities/transferencia.entity';

export interface AnalyticsFiltro {
  desde?: Date;
  hasta?: Date;
}

export interface SerieDiariaDto {
  fecha: string;
  transferencias: number;
}

export interface AnalyticsResumenDto {
  registrosAnalizados: number;
  porResultado: Record<string, number>;
  porTipo: { DEBITO: number; CREDITO: number };
  volumenPorTipo: { DEBITO: number; CREDITO: number };
  serieDiaria: SerieDiariaDto[];
  indicadores: {
    tasaRechazo: number;
    debitosRechazados: number;
    montoRechazado: number;
    volumenAprobado: number;
    cuentaMasFrecuente?: { cuenta: string; operaciones: number };
  };
}

function buildDateWhere(
  filtro: AnalyticsFiltro,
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
 * Agregaciones operativas para monitorear riesgo, rechazo y volumen.
 */
@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(TransferenciaEntity)
    private readonly repo: Repository<TransferenciaEntity>,
  ) {}

  async resumen(
    limite = 8000,
    filtro: AnalyticsFiltro = {},
  ): Promise<AnalyticsResumenDto> {
    const rows = await this.repo.find({
      where: buildDateWhere(filtro),
      order: { createdAt: 'DESC' },
      take: Math.min(limite, 20_000),
    });

    const porResultado: Record<string, number> = {};
    const porTipo = { DEBITO: 0, CREDITO: 0 };
    const volumenPorTipo = { DEBITO: 0, CREDITO: 0 };
    const serieMap = new Map<string, number>();
    const cuentaFreq = new Map<string, number>();

    let debitosRechazados = 0;
    let montoRechazado = 0;
    let volumenAprobado = 0;

    for (const r of rows) {
      porResultado[r.resultadoBatch] =
        (porResultado[r.resultadoBatch] ?? 0) + 1;

      if (r.tipo === 'DEBITO' || r.tipo === 'CREDITO') {
        porTipo[r.tipo]++;
        volumenPorTipo[r.tipo] += r.monto;
      }

      const day = r.createdAt.toISOString().slice(0, 10);
      serieMap.set(day, (serieMap.get(day) ?? 0) + 1);

      cuentaFreq.set(
        r.cuentaSolicitada,
        (cuentaFreq.get(r.cuentaSolicitada) ?? 0) + 1,
      );

      if (r.tipo === 'DEBITO' && r.resultadoBatch !== 'OK') {
        debitosRechazados++;
      }
      if (r.resultadoBatch === 'OK') {
        volumenAprobado += r.monto;
      } else {
        montoRechazado += r.monto;
      }
    }

    const serieDiaria = [...serieMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([fecha, transferencias]) => ({ fecha, transferencias }));

    const total = rows.length;
    const fallos = rows.filter((r) => r.resultadoBatch !== 'OK').length;
    const tasaRechazo =
      total === 0 ? 0 : Math.round((fallos / total) * 1000) / 1000;

    let cuentaMasFrecuente: { cuenta: string; operaciones: number } | undefined;
    for (const [cuenta, operaciones] of cuentaFreq.entries()) {
      if (!cuentaMasFrecuente || operaciones > cuentaMasFrecuente.operaciones) {
        cuentaMasFrecuente = { cuenta, operaciones };
      }
    }

    return {
      registrosAnalizados: total,
      porResultado,
      porTipo,
      volumenPorTipo: {
        DEBITO: Math.round(volumenPorTipo.DEBITO * 100) / 100,
        CREDITO: Math.round(volumenPorTipo.CREDITO * 100) / 100,
      },
      serieDiaria,
      indicadores: {
        tasaRechazo,
        debitosRechazados,
        montoRechazado: Math.round(montoRechazado * 100) / 100,
        volumenAprobado: Math.round(volumenAprobado * 100) / 100,
        cuentaMasFrecuente,
      },
    };
  }
}
