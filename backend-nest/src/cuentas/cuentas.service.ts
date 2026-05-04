import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import { cuentasDatPath } from '../config/bank-core-paths';
import { CuentaDto } from './dto/cuenta.dto';

/**
 * Lectura del maestro CUENTAS.DAT para exponer el estado del ledger
 * sin exponer el sistema de ficheros al navegador.
 */
@Injectable()
export class CuentasService {
  private readonly logger = new Logger(CuentasService.name);

  async listar(): Promise<CuentaDto[]> {
    const path = cuentasDatPath();
    let contenido: string;
    try {
      contenido = await fs.readFile(path, 'utf8');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      this.logger.error(`No se pudo leer ${path}: ${msg}`);
      throw new InternalServerErrorException('No se pudo leer CUENTAS.DAT.');
    }

    const lineas = contenido
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const resultado: CuentaDto[] = [];

    for (const linea of lineas) {
      const partes = linea.split('|').map((p) => p.trim());
      if (partes.length < 3) {
        this.logger.warn(`Linea ignorada (formato invalido): ${linea}`);
        continue;
      }
      const [cuenta, nombre, saldoRaw] = partes;
      const saldo = Number(saldoRaw.replace(',', '.'));
      if (!cuenta || Number.isNaN(saldo)) {
        this.logger.warn(`Linea ignorada (cuenta o saldo invalido): ${linea}`);
        continue;
      }
      resultado.push({ cuenta, nombre: nombre || '(sin nombre)', saldo });
    }

    resultado.sort((a, b) => a.cuenta.localeCompare(b.cuenta));
    return resultado;
  }
}
