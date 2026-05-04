import {
  BadRequestException,
  Controller,
  Logger,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { BatchService } from './batch.service';

const upload = memoryStorage();

@Controller()
export class BatchController {
  private readonly logger = new Logger(BatchController.name);

  constructor(private readonly batchService: BatchService) {}

  /**
   * Sube un CSV con columnas: cuenta,tipo,monto (cabecera obligatoria).
   * Procesa fila a fila invocando el mismo batch COBOL que una transferencia unitaria.
   */
  @Post('batch/csv')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: upload,
      limits: { fileSize: 512 * 1024 },
    }),
  )
  async cargarCsv(@UploadedFile() file?: Express.Multer.File) {
    if (!file?.buffer?.length) {
      throw new BadRequestException(
        'Adjunta un archivo CSV en el campo "file".',
      );
    }
    if (!file.originalname.toLowerCase().endsWith('.csv')) {
      this.logger.warn(`Nombre de archivo no .csv: ${file.originalname}`);
    }
    this.logger.log(`POST /batch/csv (${file.size} bytes)`);
    return this.batchService.procesarCsv(file.buffer);
  }
}
