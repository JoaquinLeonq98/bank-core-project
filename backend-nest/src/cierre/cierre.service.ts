import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { promises as fs } from 'fs';
import { And, LessThan, MoreThanOrEqual, Repository } from 'typeorm';
import { cierreFlatPath, mainframeDir } from '../config/bank-core-paths';
import { CuentasService } from '../cuentas/cuentas.service';
import { TransferenciaEntity } from '../database/entities/transferencia.entity';
import { CierreResponseDto } from './dto/cierre-response.dto';

const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

@Injectable()
export class CierreService {
  private readonly logger = new Logger(CierreService.name);

  constructor(
    @InjectRepository(TransferenciaEntity)
    private readonly repo: Repository<TransferenciaEntity>,
    private readonly cuentas: CuentasService,
  ) {}

  /**
   * Rango [inicio, finExcl) en UTC para un día calendario YYYY-MM-DD.
   */
  private rangoUtcDia(fechaYmd: string): { inicio: Date; finExcl: Date } {
    if (!FECHA_RE.test(fechaYmd)) {
      throw new BadRequestException(
        'fecha debe ser YYYY-MM-DD (día en calendario UTC).',
      );
    }
    const inicio = new Date(`${fechaYmd}T00:00:00.000Z`);
    if (Number.isNaN(inicio.getTime())) {
      throw new BadRequestException('fecha inválida.');
    }
    const finExcl = new Date(inicio);
    finExcl.setUTCDate(finExcl.getUTCDate() + 1);
    return { inicio, finExcl };
  }

  fechaHoyUtc(): string {
    return new Date().toISOString().slice(0, 10);
  }

  async ejecutar(fechaInput?: string): Promise<CierreResponseDto> {
    const fecha = fechaInput?.trim() || this.fechaHoyUtc();
    const { inicio, finExcl } = this.rangoUtcDia(fecha);

    const rows = await this.repo.find({
      where: {
        createdAt: And(MoreThanOrEqual(inicio), LessThan(finExcl)),
      },
      order: { createdAt: 'ASC' },
    });

    const porResultado: Record<string, number> = {};
    let volumenAprobado = 0;
    let operacionesRechazadas = 0;

    for (const r of rows) {
      porResultado[r.resultadoBatch] = (porResultado[r.resultadoBatch] ?? 0) + 1;
      if (r.resultadoBatch === 'OK') {
        volumenAprobado += r.monto;
      } else {
        operacionesRechazadas += 1;
      }
    }

    const cuentas = await this.cuentas.listar();
    const saldoTotalMaestro = cuentas.reduce((s, c) => s + c.saldo, 0);

    const generadoEn = new Date().toISOString();
    const outPath = cierreFlatPath(fecha);
    const lineas: string[] = [];

    lineas.push(
      `HEADER|CIERRE_DIARIO|${fecha}|${generadoEn}|BANK_CORE_V1`,
    );
    lineas.push(
      `RESUMEN|movimientos=${rows.length}|volumen_aprobado=${volumenAprobado.toFixed(2)}|rechazos=${operacionesRechazadas}|saldo_maestro_total=${saldoTotalMaestro.toFixed(2)}`,
    );
    for (const [k, v] of Object.entries(porResultado).sort((a, b) =>
      a[0].localeCompare(b[0]),
    )) {
      lineas.push(`RESULTADO|${k}|${v}`);
    }
    lineas.push('---');
    lineas.push('MAESTRO_CUENTAS');
    for (const c of cuentas) {
      lineas.push(
        `${c.cuenta}|${c.nombre}|${c.saldo.toFixed(2)}`,
      );
    }
    lineas.push('---');
    lineas.push('MOVIMIENTOS_PERIODO');
    for (const r of rows) {
      const saldo =
        r.saldoReportado === null || Number.isNaN(r.saldoReportado)
          ? ''
          : r.saldoReportado.toFixed(2);
      lineas.push(
        `${r.createdAt.toISOString()}|${r.cuentaSolicitada}|${r.tipo}|${r.monto.toFixed(2)}|${r.resultadoBatch}|${saldo}`,
      );
    }
    lineas.push(`FOOTER|CIERRE_FIN|${fecha}|${generadoEn}`);

    const body = `${lineas.join('\n')}\n`;
    try {
      await fs.mkdir(mainframeDir(), { recursive: true });
      await fs.writeFile(outPath, body, 'utf8');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      this.logger.error(`No se pudo escribir ${outPath}: ${msg}`);
      throw new InternalServerErrorException('No se pudo escribir el archivo de cierre.');
    }

    this.logger.log(
      `Cierre ${fecha}: ${rows.length} movimientos → ${outPath}`,
    );

    const rel = `mainframe/CIERRE_${fecha.replaceAll('-', '')}.DAT`;
    return {
      fecha,
      archivoRelativo: rel,
      movimientosDelPeriodo: rows.length,
      porResultado,
      volumenAprobado,
      operacionesRechazadas,
      saldoTotalMaestro,
      generadoEn,
    };
  }

  async leerArchivoCierre(fechaInput: string): Promise<Buffer> {
    const fecha = fechaInput?.trim();
    if (!fecha || !FECHA_RE.test(fecha)) {
      throw new BadRequestException('Query fecha (YYYY-MM-DD) requerida.');
    }
    const path = cierreFlatPath(fecha);
    try {
      return await fs.readFile(path);
    } catch {
      throw new NotFoundException(
        `No existe cierre para ${fecha}. Genere primero con POST /cierre.`,
      );
    }
  }
}
