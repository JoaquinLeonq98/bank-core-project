import { Controller, Get, Logger } from '@nestjs/common';
import { CuentaDto } from './dto/cuenta.dto';
import { CuentasService } from './cuentas.service';

@Controller('cuentas')
export class CuentasController {
  private readonly logger = new Logger(CuentasController.name);

  constructor(private readonly cuentasService: CuentasService) {}

  /** Devuelve el maestro legacy tal como esta reflejado en CUENTAS.DAT (post-batch). */
  @Get()
  async listar(): Promise<CuentaDto[]> {
    this.logger.log('GET /cuentas');
    return this.cuentasService.listar();
  }
}
