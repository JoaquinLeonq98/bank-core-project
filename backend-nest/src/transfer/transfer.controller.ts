import { Body, Controller, Logger, Post } from '@nestjs/common';
import { CreateTransferDto } from './dto/create-transfer.dto';
import { TransferResponseDto } from './dto/transfer-response.dto';
import { TransferService } from './transfer.service';

@Controller('transfer')
export class TransferController {
  private readonly logger = new Logger(TransferController.name);

  constructor(private readonly transferService: TransferService) {}

  /**
   * Recibe una transferencia, genera TRANS.DAT, ejecuta el job batch simulado
   * y devuelve el contenido interpretado de REPORTE.DAT.
   */
  @Post()
  async crearTransferencia(
    @Body() dto: CreateTransferDto,
  ): Promise<TransferResponseDto> {
    this.logger.log(`POST /transfer cuenta=${dto.cuenta} tipo=${dto.tipo}`);
    return this.transferService.ejecutarTransferencia(dto);
  }
}
