import {
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import { promisify } from 'util';
import {
  reporteDatPath,
  resolveBankCoreRoot,
  runJobScriptPath,
  transferDatPath,
} from '../config/bank-core-paths';
import { HistorialService } from '../historial/historial.service';
import { CreateTransferDto } from './dto/create-transfer.dto';
import { TransferResponseDto } from './dto/transfer-response.dto';

const execFileAsync = promisify(execFile);

/** Parsea REPORTE.DAT: cuenta|status|saldo_final */
export interface ReporteParsed {
  cuenta: string;
  status: string;
  saldoFinal: number;
}

@Injectable()
export class TransferService {
  private readonly logger = new Logger(TransferService.name);

  constructor(private readonly historialService: HistorialService) {}

  async ejecutarTransferencia(
    dto: CreateTransferDto,
  ): Promise<TransferResponseDto> {
    const cuentaNorm = dto.cuenta.trim();
    const linea = `${cuentaNorm}|${dto.tipo}|${dto.monto.toFixed(2)}`;
    const transPath = transferDatPath();
    const scriptPath = runJobScriptPath();
    const root = resolveBankCoreRoot();

    this.logger.log(`Escribiendo transacción en ${transPath}: ${linea}`);
    await fs.writeFile(transPath, `${linea}\n`, 'utf8');

    try {
      this.logger.log(`Invocando job batch: ${scriptPath}`);
      const { stderr } = await execFileAsync(scriptPath, [], {
        cwd: root,
        timeout: 120_000,
      });
      if (stderr?.trim()) {
        this.logger.warn(`Salida stderr del job: ${stderr.trim()}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Fallo al ejecutar batch: ${msg}`);
      await this.historialService.registrar({
        cuentaSolicitada: cuentaNorm,
        tipo: dto.tipo,
        monto: dto.monto,
        resultadoBatch: 'BATCH_EXEC_ERROR',
        saldoReportado: null,
      });
      throw new ServiceUnavailableException(
        'El procesamiento batch (simulación mainframe) no pudo completarse.',
      );
    }

    let reporte: ReporteParsed;
    try {
      reporte = await this.leerReporte();
    } catch (err) {
      await this.historialService.registrar({
        cuentaSolicitada: cuentaNorm,
        tipo: dto.tipo,
        monto: dto.monto,
        resultadoBatch: 'REPORTE_READ_ERROR',
        saldoReportado: null,
      });
      throw err;
    }

    const resp = this.construirRespuesta(reporte);
    await this.historialService.registrar({
      cuentaSolicitada: cuentaNorm,
      tipo: dto.tipo,
      monto: dto.monto,
      resultadoBatch: reporte.status,
      saldoReportado: reporte.saldoFinal,
    });
    return resp;
  }

  private async leerReporte(): Promise<ReporteParsed> {
    const path = reporteDatPath();
    let contenido: string;
    try {
      contenido = await fs.readFile(path, 'utf8');
    } catch {
      this.logger.error(`No se pudo leer ${path} tras el batch`);
      throw new InternalServerErrorException(
        'REPORTE.DAT no disponible tras el job.',
      );
    }

    const linea = contenido.split(/\r?\n/).find((l) => l.trim().length > 0);
    if (!linea) {
      throw new InternalServerErrorException('REPORTE.DAT vacío.');
    }

    const partes = linea.split('|').map((p) => p.trim());
    if (partes.length < 3) {
      throw new InternalServerErrorException(
        `Formato inválido en REPORTE.DAT: ${linea}`,
      );
    }

    const saldo = Number(partes[2].replace(',', '.'));
    if (Number.isNaN(saldo)) {
      throw new InternalServerErrorException(
        `Saldo no numérico en REPORTE.DAT: ${partes[2]}`,
      );
    }

    return {
      cuenta: partes[0],
      status: partes[1],
      saldoFinal: saldo,
    };
  }

  private construirRespuesta(reporte: ReporteParsed): TransferResponseDto {
    const mensaje = this.mensajeHumano(reporte.status);
    this.logger.log(
      `Resultado batch status=${reporte.status} saldo=${reporte.saldoFinal}`,
    );

    return {
      status: reporte.status,
      saldoActualizado: reporte.saldoFinal,
      mensaje,
    };
  }

  private mensajeHumano(status: string): string {
    const mapa: Record<string, string> = {
      OK: 'Transacción aplicada correctamente en el ledger legacy.',
      ERROR_INSUFICIENTE: 'Saldo insuficiente para procesar el débito.',
      ERROR_NO_EXISTE: 'La cuenta no existe en CUENTAS.DAT.',
      ERROR_TRANS_INVALIDA: 'La transacción enviada no pasó validación COBOL.',
      ERROR_ARCHIVO_VACIO:
        'El maestro CUENTAS.DAT no contiene registros válidos.',
      ERROR_ESCRITURA: 'El batch no pudo escribir el maestro CUENTAS.DAT.',
    };
    return mapa[status] ?? `Estado batch no catalogado: ${status}`;
  }
}
