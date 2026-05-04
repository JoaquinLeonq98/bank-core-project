import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { mkdirSync } from 'fs';
import { dirname } from 'path';
import { sqliteDatabasePath } from '../config/bank-core-paths';
import { TransferenciaEntity } from './entities/transferencia.entity';

/**
 * Base operacional local (`data/bank-core.sqlite` por defecto).
 * `synchronize: true` simplifica el entorno local; en despliegues reales usar migraciones.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        const database = sqliteDatabasePath();
        mkdirSync(dirname(database), { recursive: true });
        return {
          type: 'better-sqlite3' as const,
          database,
          entities: [TransferenciaEntity],
          synchronize: true,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
