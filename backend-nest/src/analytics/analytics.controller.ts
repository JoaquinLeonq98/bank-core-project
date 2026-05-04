import { Controller, Get, Logger, Query } from '@nestjs/common';
import type { AnalyticsFiltro } from './analytics.service';
import { AnalyticsService } from './analytics.service';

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

@Controller('analytics')
export class AnalyticsController {
  private readonly logger = new Logger(AnalyticsController.name);

  constructor(private readonly analytics: AnalyticsService) {}

  /** Serie temporal y distribuciones para monitoreo operativo. */
  @Get('resumen')
  async resumen(
    @Query('limite') limiteRaw?: string,
    @Query('desde') desdeRaw?: string,
    @Query('hasta') hastaRaw?: string,
  ) {
    const n = limiteRaw ? parseInt(limiteRaw, 10) : 8000;
    const limite = Number.isNaN(n) ? 8000 : n;
    const filtro: AnalyticsFiltro = {
      desde: parseDateParam(desdeRaw),
      hasta: parseDateParam(hastaRaw, true),
    };
    this.logger.log(
      `GET /analytics/resumen limite=${limite} desde=${desdeRaw ?? '-'} hasta=${hastaRaw ?? '-'}`,
    );
    return this.analytics.resumen(limite, filtro);
  }
}
