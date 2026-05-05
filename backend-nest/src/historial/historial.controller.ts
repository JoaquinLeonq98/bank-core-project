import { Controller, Get, Logger, Post, Query } from '@nestjs/common';
import { HistorialLineDto } from './dto/historial-line.dto';
import type { HistorialFiltro } from './historial.service';
import { HistorialService } from './historial.service';

function parseDateParam(raw?: string, endOfDay = false): Date | undefined {
  if (!raw?.trim()) {
    return undefined;
  }
  const value = raw.trim();
  const date =
    /^\d{4}-\d{2}-\d{2}$/.test(value) && endOfDay
      ? new Date(`${value}T23:59:59.999Z`)
      : /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00.000Z`)
        : new Date(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

@Controller('historial')
export class HistorialController {
  private readonly logger = new Logger(HistorialController.name);

  constructor(private readonly historialService: HistorialService) {}

  /**
   * Reescribe `mainframe/HISTORIAL.DAT` con todos los registros de la bitácora SQLite
   * (misma fuente que la tabla de la web). Útil si el archivo quedó desfasado.
   */
  @Post('sincronizar-archivo')
  async sincronizarArchivo(): Promise<{ lineas: number }> {
    const lineas = await this.historialService.rebuildHistorialFlatFileFromDb();
    this.logger.log(`POST /historial/sincronizar-archivo → ${lineas} líneas`);
    return { lineas };
  }

  /** Lista la bitácora operacional (más reciente primero). */
  @Get()
  async listar(
    @Query('limite') limiteRaw?: string,
    @Query('desde') desdeRaw?: string,
    @Query('hasta') hastaRaw?: string,
  ): Promise<HistorialLineDto[]> {
    const parsed = limiteRaw !== undefined ? parseInt(limiteRaw, 10) : 100;
    const limite = Number.isNaN(parsed) ? 100 : parsed;
    const filtro: HistorialFiltro = {
      desde: parseDateParam(desdeRaw),
      hasta: parseDateParam(hastaRaw, true),
    };
    this.logger.log(
      `GET /historial limite=${limite} desde=${desdeRaw ?? '-'} hasta=${hastaRaw ?? '-'}`,
    );
    return this.historialService.listar(limite, filtro);
  }
}
