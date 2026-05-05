import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CuentasModule } from '../cuentas/cuentas.module';
import { TransferenciaEntity } from '../database/entities/transferencia.entity';
import { CierreController } from './cierre.controller';
import { CierreService } from './cierre.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TransferenciaEntity]),
    CuentasModule,
  ],
  controllers: [CierreController],
  providers: [CierreService],
  exports: [CierreService],
})
export class CierreModule {}
