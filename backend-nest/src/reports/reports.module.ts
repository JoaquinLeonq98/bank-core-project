import { Module } from '@nestjs/common';
import { CuentasModule } from '../cuentas/cuentas.module';
import { HistorialModule } from '../historial/historial.module';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [CuentasModule, HistorialModule],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
