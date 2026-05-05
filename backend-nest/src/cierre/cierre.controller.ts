import { Body, Controller, Get, Logger, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CierreRequestDto } from './dto/cierre-request.dto';
import { CierreResponseDto } from './dto/cierre-response.dto';
import { CierreService } from './cierre.service';

@Controller('cierre')
export class CierreController {
  private readonly logger = new Logger(CierreController.name);

  constructor(private readonly cierre: CierreService) {}

  /**
   * Genera el dataset de corte diario en mainframe/CIERRE_YYYYMMDD.DAT
   * (resumen, maestro y detalle del periodo en UTC).
   */
  @Post()
  async generar(@Body() dto: CierreRequestDto): Promise<CierreResponseDto> {
    this.logger.log(`POST /cierre fecha=${dto.fecha ?? '(hoy UTC)'}`);
    return this.cierre.ejecutar(dto.fecha);
  }

  /** Descarga un cierre previamente generado. */
  @Get('archivo')
  async descargar(
    @Query('fecha') fecha: string,
    @Res() res: Response,
  ): Promise<void> {
    this.logger.log(`GET /cierre/archivo fecha=${fecha}`);
    const buf = await this.cierre.leerArchivoCierre(fecha);
    const compact = fecha.replaceAll('-', '');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="CIERRE_${compact}.DAT"`,
    );
    res.send(buf);
  }
}
