import { Controller, Get, Logger, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  private readonly logger = new Logger(ReportsController.name);

  constructor(private readonly reports: ReportsService) {}

  @Get('export/cuentas.csv')
  async exportCuentas(@Res() res: Response): Promise<void> {
    this.logger.log('GET /reports/export/cuentas.csv');
    const body = await this.reports.cuentasCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cuentas.csv"');
    res.send(`\ufeff${body}`);
  }

  @Get('export/historial.csv')
  async exportHistorial(@Res() res: Response): Promise<void> {
    this.logger.log('GET /reports/export/historial.csv');
    const body = await this.reports.historialCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="historial_transferencias.csv"',
    );
    res.send(`\ufeff${body}`);
  }

  @Get('export/combinado.csv')
  async exportCombinado(@Res() res: Response): Promise<void> {
    this.logger.log('GET /reports/export/combinado.csv');
    const body = await this.reports.combinadoCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="bank_core_export.csv"',
    );
    res.send(`\ufeff${body}`);
  }
}
