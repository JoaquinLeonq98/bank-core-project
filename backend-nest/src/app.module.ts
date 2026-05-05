import { Module } from '@nestjs/common';
import { AuthModule as BetterAuthNestModule } from '@thallesp/nestjs-better-auth';
import { auth } from './auth';
import { AnalyticsModule } from './analytics/analytics.module';
import { BatchModule } from './batch/batch.module';
import { CierreModule } from './cierre/cierre.module';
import { CuentasModule } from './cuentas/cuentas.module';
import { DatabaseModule } from './database/database.module';
import { HistorialModule } from './historial/historial.module';
import { ReportsModule } from './reports/reports.module';
import { TransferModule } from './transfer/transfer.module';

const disableAuthGuardForTests = process.env.E2E_NO_AUTH === 'true';

@Module({
  imports: [
    DatabaseModule,
    BetterAuthNestModule.forRoot({
      auth,
      disableTrustedOriginsCors: true,
      disableGlobalAuthGuard: disableAuthGuardForTests,
    }),
    TransferModule,
    CuentasModule,
    HistorialModule,
    ReportsModule,
    BatchModule,
    AnalyticsModule,
    CierreModule,
  ],
})
export class AppModule {}
